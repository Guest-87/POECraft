using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

static class UpdateHost {
    [STAThread] static int Main(string[] args) {
        try {
            if (args.Length != 3) throw new ArgumentException("更新參數不完整。");
            string install = Path.GetFullPath(args[0]);
            string stage = Path.GetDirectoryName(System.Reflection.Assembly.GetExecutingAssembly().Location);
            if (!Path.GetFileName(stage).StartsWith(".poecraft-update-", StringComparison.Ordinal) ||
                !string.Equals(Path.GetDirectoryName(stage), install.TrimEnd(Path.DirectorySeparatorChar), StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("更新暫存目錄不符。");
            int pid = int.Parse(args[1]);
            var version = new Version(args[2]);
            try {
                using (var app = Process.GetProcessById(pid)) {
                    if (!app.WaitForExit(60000)) throw new InvalidOperationException("原程式尚未關閉，請關閉後重試。");
                }
            } catch (ArgumentException) { /* Already closed. */ }
            UpdatePackage.Validate(Path.Combine(stage, "payload"), version);
            UpdatePackage.ReplaceFiles(install, stage);
            try {
                var restarted=Process.Start(new ProcessStartInfo(Path.Combine(install,"POECraft.exe")){WorkingDirectory=install,UseShellExecute=true});
                if(restarted==null)throw new InvalidOperationException("無法重新啟動程式。");
                restarted.Dispose();
                try{InstallerMaintenance.RefreshVersion(install,version);}catch{}
                try{InstallerMaintenance.Consolidate(install);}catch{}
            } catch { UpdatePackage.RestoreFiles(install,stage);throw; }
            try{Directory.Delete(Path.Combine(stage,"backup"),true);}catch{}
            try{Directory.Delete(Path.Combine(stage,"payload"),true);}catch{}
            return 0;
        } catch (Exception error) {
            MessageBox.Show("更新未完成。原版本的備份保留在更新暫存目錄。\n" + error.Message,
                "POECraft 更新", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return 1;
        }
    }
}
