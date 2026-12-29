using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

static class Uninstall {
    [STAThread] static int Main(string[] args){
        try{
            if(args.Length==3&&args[0]=="--remove"){
                string install=Path.GetFullPath(args[1]);
                int pid=int.Parse(args[2]);
                try{using(var process=Process.GetProcessById(pid)){if(!process.WaitForExit(15000))throw new InvalidOperationException("解除安裝程序尚未退出。");}}
                catch(ArgumentException){}
                InstallerMaintenance.Remove(install);
                MessageBox.Show("POECraft 已解除安裝。書籤及本機使用者資料已保留。","POECraft");
                return 0;
            }
            string location=Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);
            if(!File.Exists(Path.Combine(location,InstallerMaintenance.Marker)))throw new InvalidOperationException("找不到安裝標記。");
            InstallerMaintenance.EnsureClosed(location);
            if(MessageBox.Show("解除安裝這個 POECraft 版本？\n書籤與本機使用者資料將保留。","POECraft",MessageBoxButtons.OKCancel,MessageBoxIcon.Question)!=DialogResult.OK)return 0;
            string temp=Path.Combine(Path.GetTempPath(),"POECraft-remove-"+Guid.NewGuid().ToString("N")+".exe");
            File.Copy(Assembly.GetExecutingAssembly().Location,temp);
            Process.Start(new ProcessStartInfo(temp){UseShellExecute=false,Arguments="--remove \""+location+"\" "+Process.GetCurrentProcess().Id});
            return 0;
        }catch(Exception error){MessageBox.Show("解除安裝未完成："+error.Message,"POECraft");return 1;}
    }
}
