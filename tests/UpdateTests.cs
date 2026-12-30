using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Threading.Tasks;

static class UpdateTests {
    static void Assert(bool result,string message) {
        if(!result) throw new Exception(message);
    }
    static void Reject(Action action,string message) {
        try{action();}catch{ return; }
        throw new Exception("Expected rejection: "+message);
    }
    static string Metadata(string tag,string digest,string url=null) {
        return "{\"tag_name\":\""+tag+"\",\"draft\":false,\"prerelease\":false,\"assets\":[{\"name\":\"POECraft-win-x64.zip\",\"browser_download_url\":\""+
            (url??"https://github.com/Guest-87/POECraft/releases/download/"+tag+"/POECraft-win-x64.zip")+"\",\"size\":1000,\"digest\":\"sha256:"+digest+"\"}]}";
    }
    static void Main(string[] args) {
        string root=Path.GetFullPath(args[0]),archive=Path.GetFullPath(args[1]);
        Directory.CreateDirectory(root);
        string hash=new string('a',64);
        var current=UpdatePackage.Current;
        var next=new Version(current.Major,current.Minor,current.Build+1);
        string nextTag="v"+next;
        Assert(UpdatePackage.ParseRelease(Metadata("v"+current,hash))==null,"Already current");
        Assert(UpdatePackage.ParseRelease(Metadata("v0.0.0",hash))==null,"No downgrade");
        Assert(UpdatePackage.ParseRelease(Metadata(nextTag,hash)).Version==next,"New version");
        Reject(()=>UpdatePackage.ParseRelease(Metadata(nextTag,"bad")),"Bad digest");
        Reject(()=>UpdatePackage.ParseRelease(Metadata(nextTag,hash,"https://example.com/update.zip")),"Wrong repo");
        string install=Path.Combine(root,"install"), stage=Path.Combine(install,".poecraft-update-test"), payload=Path.Combine(stage,"payload");
        Directory.CreateDirectory(install);
        UpdatePackage.Extract(archive,payload,current);
        Assert(!File.Exists(Path.Combine(payload,"web","fonts-cache","Fontin-Regular.ttf")),"No restricted Fontin redistribution");
        Assert(!Directory.GetFiles(Path.Combine(payload,"web","artwork-cache"),"*.webp").Any(),"No artwork redistribution");
        File.WriteAllText(Path.Combine(install,"POECraft.exe"),"old app");
        Directory.CreateDirectory(Path.Combine(install,"web","artwork-cache"));
        File.WriteAllText(Path.Combine(install,"web","old.js"),"old content");
        string local=Path.Combine(install,"web","artwork-cache",new string('a',32)+".webp");
        File.WriteAllText(local,"local image");
        File.WriteAllText(Path.Combine(install,"other.txt"),"private file");
        UpdatePackage.KeepLocalAssets(install,payload);
        UpdatePackage.ReplaceFiles(install,stage);
        UpdatePackage.Validate(install,current);
        Assert(File.ReadAllText(local)=="local image","Cache preserved");
        Assert(File.ReadAllText(Path.Combine(install,"other.txt"))=="private file","Unrelated data preserved");
        Assert(File.ReadAllText(Path.Combine(stage,"backup","POECraft.exe"))=="old app","Backup retained");
        string failed=Path.Combine(install,".poecraft-update-broken");
        UpdatePackage.Extract(archive,Path.Combine(failed,"payload"),current);
        File.Delete(Path.Combine(failed,"payload","WebView2Loader.dll"));
        Reject(()=>UpdatePackage.ReplaceFiles(install,failed),"Interrupted swap");
        UpdatePackage.Validate(install,current);
        Assert(File.Exists(local),"Rollback retained old cache");
        // A later failure (the new EXE cannot launch) must also restore the
        // complete preceding installation, including its local assets.
        string restartFailed=Path.Combine(install,".poecraft-update-restart-failed");
        string oldWeb=Path.Combine(install,"web","rollback-probe.txt");
        File.WriteAllText(oldWeb,"previous complete installation");
        byte[] previousExe=File.ReadAllBytes(Path.Combine(install,"POECraft.exe"));
        UpdatePackage.Extract(archive,Path.Combine(restartFailed,"payload"),current);
        UpdatePackage.KeepLocalAssets(install,Path.Combine(restartFailed,"payload"));
        UpdatePackage.ReplaceFiles(install,restartFailed);
        Assert(!File.Exists(oldWeb),"New files are active before restart");
        UpdatePackage.RestoreFiles(install,restartFailed);
        UpdatePackage.Validate(install,current);
        Assert(File.ReadAllBytes(Path.Combine(install,"POECraft.exe")).SequenceEqual(previousExe),"Exact previous executable restored");
        Assert(File.ReadAllText(oldWeb)=="previous complete installation","Previous web folder restored");
        Assert(File.ReadAllText(local)=="local image"&&File.ReadAllText(Path.Combine(install,"other.txt"))=="private file","Restart rollback preserved local and unrelated data");
        string bad=Path.Combine(root,"bad.zip");
        using(var zip=ZipFile.Open(bad,ZipArchiveMode.Create))zip.CreateEntry("../outside.txt");
        Reject(()=>UpdatePackage.Extract(bad,Path.Combine(root,"bad"),current),"Path traversal");
        Reject(()=>UpdatePackage.Extract(archive,Path.Combine(root,"wrongversion"),next),"Version mismatch");
        Console.WriteLine("PASS version comparison, hash metadata, package extraction, local caches, backup, interrupted-swap and restart rollback, traversal and version mismatch");
    }
}
