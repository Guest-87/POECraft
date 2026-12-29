using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

static class LocalAssets {
    static Dictionary<string,string> Artwork(string web) {
        string source = File.ReadAllText(Path.Combine(web, "artwork.js"));
        int start = source.IndexOf('{'), end = source.LastIndexOf('}');
        if(start < 0 || end <= start) throw new InvalidDataException("圖片清單無法讀取。");
        return new JavaScriptSerializer().Deserialize<Dictionary<string,string>>(source.Substring(start,end-start+1));
    }
    static string Filename(string url) {
        Uri uri;
        if (!Uri.TryCreate(url, UriKind.Absolute, out uri) || uri.Scheme != "https" ||
            uri.Host != "cdn.poe2db.tw" || !uri.AbsolutePath.StartsWith("/image/Art/2DItems/") ||
            !(uri.AbsolutePath.EndsWith(".webp") || uri.AbsolutePath.EndsWith(".png")))
            throw new InvalidDataException("圖片來源無效。");
        using (var hash = SHA256.Create())
            return BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(url))).Replace("-", "").ToLowerInvariant().Substring(0,32) + Path.GetExtension(uri.AbsolutePath);
    }
    static readonly string[] Fontin = {"Fontin-Regular.ttf","Fontin-Bold.ttf","Fontin-SmallCaps.ttf","ReadMe.txt"};
    static bool ValidImage(byte[] bytes, string ext) {
        if(bytes.Length < 32 || bytes.Length > 2*1024*1024) return false;
        if(ext==".webp") return Encoding.ASCII.GetString(bytes,0,4)=="RIFF" && Encoding.ASCII.GetString(bytes,8,4)=="WEBP";
        return bytes.Take(8).SequenceEqual(new byte[]{137,80,78,71,13,10,26,10});
    }
    static bool CachedImage(string file) {
        try { return ValidImage(File.ReadAllBytes(file),Path.GetExtension(file)); } catch { return false; }
    }
    internal static async Task<int> Fetch(string web, Action<string> status) {
        string images = Path.Combine(web,"artwork-cache"), fonts = Path.Combine(web,"fonts-cache");
        Directory.CreateDirectory(images);
        Directory.CreateDirectory(fonts);
        var urls=Artwork(web).Values.Distinct().ToArray();
        var mapping = urls.ToDictionary(url=>url,url=>"artwork-cache/"+Filename(url));
        var missing = new Queue<string>(urls.Where(url=>!CachedImage(Path.Combine(images,Filename(url)))));
        int total=missing.Count, completed=0, failed=0;
        using(var client=new HttpClient(new HttpClientHandler{AllowAutoRedirect=false}){Timeout=TimeSpan.FromSeconds(20),MaxResponseContentBufferSize=2*1024*1024}){
            client.DefaultRequestHeaders.UserAgent.ParseAdd("POECraft/"+UpdatePackage.Current);
            var workers=Enumerable.Range(0,6).Select(async worker=>{
                while(true){
                    string url;
                    lock(missing){if(missing.Count==0)break;url=missing.Dequeue();}
                    string name=Filename(url);
                    try{
                        var bytes=await client.GetByteArrayAsync(url);
                        if(!ValidImage(bytes,Path.GetExtension(name)))throw new InvalidDataException();
                        File.WriteAllBytes(Path.Combine(images,name),bytes);
                    }catch{System.Threading.Interlocked.Increment(ref failed);}
                    int done=System.Threading.Interlocked.Increment(ref completed);
                    if(done%25==0 || done==total)status("下載本機圖示 "+done+"/"+total+"，失敗 "+failed);
                    await Task.Delay(80);
                }
            });
            await Task.WhenAll(workers);
        }
        File.WriteAllText(Path.Combine(images,"index.js"),"globalThis.LOCAL_ARTWORK="+new JavaScriptSerializer().Serialize(mapping)+";",new UTF8Encoding(false));
        if(Fontin.Any(name=>!File.Exists(Path.Combine(fonts,name)))){
            try{
                using(var client=new HttpClient{Timeout=TimeSpan.FromSeconds(45),MaxResponseContentBufferSize=10*1024*1024}){
                    client.DefaultRequestHeaders.UserAgent.ParseAdd("POECraft/"+UpdatePackage.Current);
                    string page=await client.GetStringAsync("https://www.exljbris.com/fontin.html");
                    var link=Regex.Match(page,@"href=[""']([^""']*fontin2_pc\.zip)[""']",RegexOptions.IgnoreCase);
                    if(!link.Success)throw new InvalidDataException();
                    var url=new Uri(new Uri("https://www.exljbris.com/fontin.html"),link.Groups[1].Value.Replace("http://","https://"));
                    if(url.Scheme!="https" || url.Host!="www.exljbris.com" && url.Host!="exljbris.com")throw new InvalidDataException();
                    var bytes=await client.GetByteArrayAsync(url);
                    using(var stream=new MemoryStream(bytes))
                    using(var zip=new ZipArchive(stream,ZipArchiveMode.Read)){
                        foreach(string name in Fontin){
                            var entry=zip.GetEntry(name);
                            if(entry==null || entry.Length>2*1024*1024)throw new InvalidDataException();
                            entry.ExtractToFile(Path.Combine(fonts,name),true);
                        }
                    }
                }
            }catch{failed++;}
        }
        return failed;
    }
}
