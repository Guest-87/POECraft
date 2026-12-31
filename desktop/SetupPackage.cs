using System;
using System.IO;
using System.Reflection;
using System.Linq;

static class SetupPackage {
    internal static string Install(string root) {
        string install=InstallerMaintenance.Destination(root);
        string parent=Path.GetDirectoryName(install);
        Directory.CreateDirectory(parent);
        bool exists=Directory.Exists(install);
        if(exists&&Directory.GetFileSystemEntries(install).Length>0){
            string exe=Path.Combine(install,"POECraft.exe");
            if(!File.Exists(exe)||!File.Exists(Path.Combine(install,InstallerMaintenance.Marker)))
                throw new IOException("選定位置已有其他資料，請選擇不同根目錄。");
            var old=AssemblyName.GetAssemblyName(exe).Version;
            if(new Version(old.Major,old.Minor,old.Build)>UpdatePackage.Current)
                throw new InvalidOperationException("此位置已有較新版，請勿降級安裝。");
            InstallerMaintenance.EnsureClosed(install);
        }
        string stage=Path.Combine(parent,".poecraft-setup-"+Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(stage);
        string archive=Path.Combine(stage,"payload.zip"),payload=Path.Combine(stage,"payload");
        try{
            WriteResource("POECraft.package",archive);
            UpdatePackage.Extract(archive,payload,UpdatePackage.Current);
            WriteResource("POECraft.uninstaller",Path.Combine(payload,"POECraft.Uninstall.exe"));
            File.WriteAllText(Path.Combine(payload,InstallerMaintenance.Marker),"POECraft");
            if(!exists){
                // A user installing the next version manually can still reuse
                // the previous version's local material cache.
                var previous=Directory.GetDirectories(parent,"v*")
                    .Where(path=>File.Exists(Path.Combine(path,InstallerMaintenance.Marker))&&File.Exists(Path.Combine(path,"POECraft.exe")))
                    .Select(path=>new{Path=path,Version=ParseDirectoryVersion(path)})
                    .Where(entry=>entry.Version!=null&&entry.Version<UpdatePackage.Current)
                    .OrderByDescending(entry=>entry.Version).FirstOrDefault();
                if(previous!=null)UpdatePackage.KeepLocalAssets(previous.Path,payload);
                Directory.Move(payload,install);
            }
            else{
                UpdatePackage.KeepLocalAssets(install,payload);
                UpdatePackage.ReplaceFiles(install,stage);
                try{
                    File.Copy(Path.Combine(payload,"POECraft.Uninstall.exe"),Path.Combine(install,"POECraft.Uninstall.exe"),true);
                    File.WriteAllText(Path.Combine(install,InstallerMaintenance.Marker),"POECraft");
                    UpdatePackage.Validate(install,UpdatePackage.Current);
                }catch{UpdatePackage.RestoreFiles(install,stage);throw;}
            }
            UpdatePackage.Validate(install,UpdatePackage.Current);
            // The committed payload has been validated; only our own staging
            // directory may be discarded after success.
            try{Directory.Delete(stage,true);}catch{}
            return install;
        }finally{
            // Only the unique staging folder created above is disposable. On a
            // reinstall the previous app stays in backup for recovery.
            if(!Directory.Exists(Path.Combine(stage,"backup"))){
                try{Directory.Delete(stage,true);}catch{}
            }
        }
    }
    static Version ParseDirectoryVersion(string path){
        Version version;
        string name=Path.GetFileName(path);
        return Version.TryParse(name.Substring(1),out version)?version:null;
    }
    static void WriteResource(string name,string path){
        using(var input=Assembly.GetExecutingAssembly().GetManifestResourceStream(name)){
            if(input==null)throw new InvalidDataException("安裝套件缺少 "+name);
            using(var output=File.Create(path))input.CopyTo(output);
        }
    }
}
