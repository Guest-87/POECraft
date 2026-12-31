using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

static class LocalAssetsTests {
    static void Main(string[] args){Run(args[0],args[1]).GetAwaiter().GetResult();}
    static async Task Run(string source,string test){
        System.Net.ServicePointManager.SecurityProtocol=System.Net.SecurityProtocolType.Tls12;
        Directory.CreateDirectory(test);
        File.Copy(Path.Combine(source,"artwork.js"),Path.Combine(test,"artwork.js"));
        string index=File.ReadAllText(Path.Combine(source,"artwork-cache","index.js"));
        var expected=new JavaScriptSerializer().Deserialize<Dictionary<string,string>>(index.Substring(index.IndexOf('{'),index.LastIndexOf('}')-index.IndexOf('{')+1));
        var actual=LocalAssets.ArtworkUrls(test);
        if(!new HashSet<string>(actual).SetEquals(expected.Keys))throw new Exception("The entire generated artwork catalog did not parse");
        string images=Path.Combine(test,"artwork-cache"),fonts=Path.Combine(test,"fonts-cache");
        Directory.CreateDirectory(images);Directory.CreateDirectory(fonts);
        // Leave two real URLs missing, including a later Object.assign entry.
        var missing=new HashSet<string>(new[]{expected.First().Value,expected.First(k=>k.Key.Contains("Expedition2/Alloy1.webp")).Value});
        foreach(var pair in expected)
            if(!missing.Contains(pair.Value))File.Copy(Path.Combine(source,pair.Value),Path.Combine(test,pair.Value));
        foreach(string asset in Directory.GetFiles(Path.Combine(source,"fonts-cache")))File.Copy(asset,Path.Combine(fonts,Path.GetFileName(asset)));
        var notified=new HashSet<string>();
        Dictionary<string,string> mapping=null;
        int failed=await LocalAssets.Fetch(test,Console.WriteLine,name=>{lock(notified)notified.Add(name);},json=>mapping=new JavaScriptSerializer().Deserialize<Dictionary<string,string>>(json));
        if(failed!=0||mapping==null||mapping.Count!=expected.Count||!expected.All(k=>mapping[k.Key]==k.Value))throw new Exception("Complete image mapping/download failed");
        if(!missing.All(file=>File.Exists(Path.Combine(test,file))&&notified.Contains(Path.GetFileName(file))))throw new Exception("Missing downloaded image or notification");
        if(Directory.GetFiles(images,"*.webp").Length+Directory.GetFiles(images,"*.png").Length!=expected.Count)throw new Exception("Missing cached file");
        Console.WriteLine("PASS entire real catalog: "+expected.Count+" URLs, missing images downloaded and notified");
    }
}
