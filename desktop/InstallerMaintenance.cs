using System;
using System.IO;
using System.Diagnostics;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Win32;

static class InstallerMaintenance {
    internal const string Marker = ".poecraft-installed";
    internal static string DefaultRoot { get { return Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData); } }
    internal static string Destination(string root) {
        if (String.IsNullOrWhiteSpace(root) || !Path.IsPathRooted(root)) throw new ArgumentException("請選擇完整的安裝路徑。");
        return Path.GetFullPath(Path.Combine(root, "POECraft", "app"));
    }
    internal static string RegistryPath(string install) {
        using(var hash=SHA256.Create()) {
            string id=BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(Path.GetFullPath(install).ToUpperInvariant()))).Replace("-","").Substring(0,16);
            return @"Software\Microsoft\Windows\CurrentVersion\Uninstall\POECraft-"+id;
        }
    }
    internal static void EnsureClosed(string install) {
        string exe=Path.Combine(install,"POECraft.exe");
        foreach(var process in Process.GetProcessesByName("POECraft")) {
            using(process) {
                string path;
                try {path=process.MainModule.FileName;}catch{continue;}
                if(String.Equals(path,exe,StringComparison.OrdinalIgnoreCase))
                    throw new InvalidOperationException("請先關閉此安裝位置的 POECraft 再繼續。");
            }
        }
    }
    internal static string ShortcutName(string install) {
        return "POECraft.lnk";
    }
    internal static void Register(string install) {
        File.WriteAllText(Path.Combine(install,Marker),"POECraft");
        using(var key=Registry.CurrentUser.CreateSubKey(RegistryPath(install))) {
            if(key==null)throw new IOException("無法登錄解除安裝資訊。");
            key.SetValue("DisplayName","POECraft");
            var v=AssemblyName.GetAssemblyName(Path.Combine(install,"POECraft.exe")).Version;
            key.SetValue("DisplayVersion",new Version(v.Major,v.Minor,v.Build).ToString());
            key.SetValue("Publisher","Guest-87");
            key.SetValue("InstallLocation",install);
            key.SetValue("DisplayIcon",Path.Combine(install,"POECraft.exe"));
            key.SetValue("UninstallString","\""+Path.Combine(install,"POECraft.Uninstall.exe")+"\"");
            key.SetValue("NoModify",1,RegistryValueKind.DWord);
            key.SetValue("NoRepair",1,RegistryValueKind.DWord);
            key.SetValue("URLInfoAbout","https://github.com/Guest-87/POECraft");
        }
    }
    internal static void RefreshVersion(string install, Version version) {
        using(var key=Registry.CurrentUser.OpenSubKey(RegistryPath(install),true)){
            if(key!=null)key.SetValue("DisplayVersion",version.ToString());
        }
    }
    internal static void Shortcut(string directory,string install) {
        Directory.CreateDirectory(directory);
        string path=Path.Combine(directory,ShortcutName(install));
        dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        dynamic link=shell.CreateShortcut(path);
        link.TargetPath=Path.Combine(install,"POECraft.exe");
        link.WorkingDirectory=install;
        link.Description="POECraft 台服做裝工作台";
        link.IconLocation=Path.Combine(install,"POECraft.exe")+",0";
        link.Save();
    }
    static void RemoveShortcut(string directory,string install) {
        if(!Directory.Exists(directory))return;
        foreach(string path in Directory.GetFiles(directory,"POECraft*.lnk")){
        try{
            dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
            dynamic link=shell.CreateShortcut(path);
            if(String.Equals((string)link.TargetPath,Path.Combine(install,"POECraft.exe"),StringComparison.OrdinalIgnoreCase))File.Delete(path);
        }catch{}
        }
    }
    static bool ManagedVersion(string path){
        Version version;
        string name=Path.GetFileName(path);
        return name.StartsWith("v",StringComparison.Ordinal)&&Version.TryParse(name.Substring(1),out version)&&File.Exists(Path.Combine(path,Marker))&&File.Exists(Path.Combine(path,"POECraft.exe"))&&(File.GetAttributes(path)&FileAttributes.ReparsePoint)==0;
    }
    internal static void Consolidate(string install){
        install=Path.GetFullPath(install);
        if(!File.Exists(Path.Combine(install,Marker)))return;
        string parent=Path.GetDirectoryName(install);
        if(!String.Equals(Path.GetFileName(parent),"POECraft",StringComparison.OrdinalIgnoreCase))return;
        foreach(string directory in new[]{Environment.GetFolderPath(Environment.SpecialFolder.Programs),Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory)}){
            if(!Directory.Exists(directory))continue;
            bool had=false;
            foreach(string linkPath in Directory.GetFiles(directory,"POECraft*.lnk"))try{
                dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
                dynamic link=shell.CreateShortcut(linkPath);
                string target=(string)link.TargetPath;
                if(String.IsNullOrWhiteSpace(target)||!String.Equals(Path.GetFileName(target),"POECraft.exe",StringComparison.OrdinalIgnoreCase))continue;
                string targetFolder=Path.GetDirectoryName(target);
                if(!String.Equals(Path.GetDirectoryName(targetFolder),parent,StringComparison.OrdinalIgnoreCase))continue;
                if(!String.Equals(targetFolder,install,StringComparison.OrdinalIgnoreCase)&&!ManagedVersion(targetFolder))continue;
                had=true;
                if(!String.Equals(Path.GetFileName(linkPath),ShortcutName(install),StringComparison.OrdinalIgnoreCase))File.Delete(linkPath);
            }catch{}
            if(had)Shortcut(directory,install);
        }
        var current=AssemblyName.GetAssemblyName(Path.Combine(install,"POECraft.exe")).Version;
        foreach(string old in Directory.GetDirectories(parent,"v*")){
            if(String.Equals(old,install,StringComparison.OrdinalIgnoreCase)||!ManagedVersion(old))continue;
            try{if(AssemblyName.GetAssemblyName(Path.Combine(old,"POECraft.exe")).Version<=current)Remove(old);}catch{}
        }
    }
    internal static void Remove(string install) {
        install=Path.GetFullPath(install);
        if(!File.Exists(Path.Combine(install,Marker)) ||
           Path.GetFileName(Path.GetDirectoryName(install))!="POECraft" ||
           (Path.GetFileName(install)!="app"&&!ManagedVersion(install)) || (File.GetAttributes(install)&FileAttributes.ReparsePoint)!=0)
            throw new InvalidOperationException("找不到有效的 POECraft 安裝標記。");
        EnsureClosed(install);
        foreach(string name in UpdatePackage.Files){
            string path=Path.Combine(install,name);
            if(name=="web"){
                if(Directory.Exists(path))Directory.Delete(path,true);
            }else if(File.Exists(path))File.Delete(path);
        }
        RemoveShortcut(Environment.GetFolderPath(Environment.SpecialFolder.Programs),install);
        RemoveShortcut(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),install);
        Registry.CurrentUser.DeleteSubKeyTree(RegistryPath(install),false);
        foreach(string name in new[]{"POECraft.Uninstall.exe",Marker}) {
            string file=Path.Combine(install,name);
            if(File.Exists(file))File.Delete(file);
        }
        if(Directory.GetFileSystemEntries(install).Length==0)Directory.Delete(install);
    }
}
