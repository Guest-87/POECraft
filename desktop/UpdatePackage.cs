using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Reflection;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Threading;
using System.Web.Script.Serialization;

static class UpdatePackage {
    internal const string Asset = "POECraft-win-x64.zip";
    internal const string Repo = "Guest-87/POECraft";
    internal static readonly string[] Files = {
        "POECraft.exe", "POECraft.Update.exe", "WebView2Loader.dll",
        "Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll", "web"
    };
    internal static Version Current {
        get {
            var v = Assembly.GetExecutingAssembly().GetName().Version;
            return new Version(v.Major, v.Minor, v.Build);
        }
    }
    internal sealed class Release {
        public Version Version;
        public string Url, Digest;
        public long Size;
    }
    internal static HttpClient Client() {
        var client = new HttpClient { Timeout = TimeSpan.FromMinutes(5) };
        client.DefaultRequestHeaders.UserAgent.ParseAdd("POECraft/" + Current);
        client.DefaultRequestHeaders.Accept.ParseAdd("application/vnd.github+json");
        return client;
    }
    internal static Release ParseRelease(string json) {
        var data = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(json);
        if (Convert.ToBoolean(data["draft"]) || Convert.ToBoolean(data["prerelease"])) return null;
        string tag = Convert.ToString(data["tag_name"]);
        Version version;
        if (!Regex.IsMatch(tag, @"^v\d+\.\d+\.\d+$") || !Version.TryParse(tag.Substring(1), out version))
            throw new InvalidDataException("版本格式無法辨識。");
        if (version <= Current) return null;
        foreach (var item in (System.Collections.IEnumerable)data["assets"]) {
            var asset = (Dictionary<string, object>)item;
            if (Convert.ToString(asset["name"]) != Asset) continue;
            string expected = "https://github.com/" + Repo + "/releases/download/" + tag + "/" + Asset;
            string url = Convert.ToString(asset["browser_download_url"]);
            object digestValue;
            string digest = asset.TryGetValue("digest", out digestValue) ? Convert.ToString(digestValue) : "";
            long size = Convert.ToInt64(asset["size"]);
            if (url != expected || !Regex.IsMatch(digest, @"^sha256:[a-fA-F0-9]{64}$") || size <= 0 || size > 250L * 1024 * 1024)
                throw new InvalidDataException("更新套件的網址、大小或 SHA-256 驗證資料不完整。");
            return new Release { Version = version, Url = url, Digest = digest.Substring(7), Size = size };
        }
        throw new InvalidDataException("新版尚未提供 Windows x64 更新套件。");
    }
    internal static async Task<Release> Latest() {
        using(var client=Client()){
            client.Timeout=TimeSpan.FromSeconds(30);
            client.MaxResponseContentBufferSize=1024*1024;
            client.DefaultRequestHeaders.CacheControl=new System.Net.Http.Headers.CacheControlHeaderValue{NoCache=true};
            // A small public release asset avoids the unauthenticated REST quota.
            using(var manifest=await client.GetAsync("https://github.com/"+Repo+"/releases/latest/download/POECraft-update.json")){
                if(manifest.IsSuccessStatusCode)return ParseRelease(await manifest.Content.ReadAsStringAsync());
                if(manifest.StatusCode!=HttpStatusCode.NotFound)ThrowUpdateResponse(manifest);
            }
            // Older releases may not yet have a version manifest.
            using(var response=await client.GetAsync("https://api.github.com/repos/"+Repo+"/releases/latest")){
                if(response.StatusCode==HttpStatusCode.NotFound)return null;
                ThrowUpdateResponse(response);
                return ParseRelease(await response.Content.ReadAsStringAsync());
            }
        }
    }
    static void ThrowUpdateResponse(HttpResponseMessage response){
        if(response.StatusCode==HttpStatusCode.Forbidden||(int)response.StatusCode==429)
            throw new InvalidOperationException("GitHub 暫時限制更新查詢，請稍後重試。");
        response.EnsureSuccessStatusCode();
    }
    internal static async Task Download(Release release, string archive, Action<string> progress) {
        using (var timeout = new CancellationTokenSource(TimeSpan.FromMinutes(5)))
        using (var client = Client())
        using (var response = await client.GetAsync(release.Url, HttpCompletionOption.ResponseHeadersRead, timeout.Token)) {
            response.EnsureSuccessStatusCode();
            using (var input = await response.Content.ReadAsStreamAsync())
            using (var output = new FileStream(archive, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            using (var sha = SHA256.Create()) {
                var buffer = new byte[65536];
                long total = 0;
                int read, last = -1;
                while ((read = await input.ReadAsync(buffer, 0, buffer.Length, timeout.Token)) != 0) {
                    total += read;
                    if (total > release.Size) throw new InvalidDataException("下載大小與發布資訊不符。");
                    sha.TransformBlock(buffer, 0, read, buffer, 0);
                    await output.WriteAsync(buffer, 0, read, timeout.Token);
                    int percent = (int)(total * 100 / release.Size);
                    if (percent != last) { last = percent; progress("正在下載更新 " + percent + "%"); }
                }
                sha.TransformFinalBlock(new byte[0], 0, 0);
                string hash = BitConverter.ToString(sha.Hash).Replace("-", "");
                if (total != release.Size || !string.Equals(hash, release.Digest, StringComparison.OrdinalIgnoreCase))
                    throw new InvalidDataException("更新檔 SHA-256 或大小驗證失敗。");
            }
        }
    }
    internal static void Extract(string archive, string destination, Version expectedVersion) {
        Directory.CreateDirectory(destination);
        string root = Path.GetFullPath(destination).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        long bytes = 0;
        using (var zip = ZipFile.OpenRead(archive)) {
            if (zip.Entries.Count > 20000) throw new InvalidDataException("更新套件檔案過多。");
            foreach (var entry in zip.Entries) {
                string name = entry.FullName.Replace('\\', '/');
                bool directory = name.EndsWith("/");
                var parts = name.TrimEnd('/').Split('/');
                if (parts.Any(p => string.IsNullOrEmpty(p) || p == "." || p == ".." ||
                    p.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0 || p.EndsWith(".") || p.EndsWith(" ") ||
                    Regex.IsMatch(p, @"^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\.|$)", RegexOptions.IgnoreCase)))
                    throw new InvalidDataException("更新套件包含不合法的路徑。");
                if (!(parts[0] == "web" && (parts.Length > 1 || directory)) &&
                    !(parts.Length == 1 && !directory && Files.Contains(parts[0]) && parts[0] != "web"))
                    throw new InvalidDataException("更新套件包含非預期檔案。");
                string target = Path.GetFullPath(Path.Combine(root, string.Join(Path.DirectorySeparatorChar.ToString(), parts)));
                if (!target.StartsWith(root, StringComparison.OrdinalIgnoreCase) || !seen.Add(target))
                    throw new InvalidDataException("更新套件包含重複或越界路徑。");
                bytes += entry.Length;
                if (bytes > 512L * 1024 * 1024) throw new InvalidDataException("更新套件解壓大小超過限制。");
                if (directory) Directory.CreateDirectory(target);
                else {
                    Directory.CreateDirectory(Path.GetDirectoryName(target));
                    entry.ExtractToFile(target, false);
                }
            }
        }
        Validate(destination, expectedVersion);
    }
    internal static void Validate(string directory, Version version) {
        foreach (string name in Files)
            if (name == "web" ? !Directory.Exists(Path.Combine(directory, name)) : !File.Exists(Path.Combine(directory, name)))
                throw new InvalidDataException("更新套件缺少 " + name);
        foreach (string name in new[] { "index.html", "data.js", "app.js" })
            if (!File.Exists(Path.Combine(directory, "web", name))) throw new InvalidDataException("更新套件缺少 " + name);
        var app = AssemblyName.GetAssemblyName(Path.Combine(directory, "POECraft.exe")).Version;
        if (new Version(app.Major, app.Minor, app.Build) != version) throw new InvalidDataException("套件版本與發布標籤不符。");
    }
    internal static void KeepLocalAssets(string install, string payload) {
        // Preserve locally obtained images/fonts in the new web directory;
        // the release contains references and redistributable resources only.
        foreach (string cache in new[] {"artwork-cache","fonts-cache"}) {
            string source=Path.Combine(install,"web",cache), target=Path.Combine(payload,"web",cache);
            if(!Directory.Exists(source))continue;
            Directory.CreateDirectory(target);
            foreach(string file in Directory.GetFiles(source)) {
                string name=Path.GetFileName(file);
                bool valid=cache=="artwork-cache"?Regex.IsMatch(name,@"^[a-f0-9]{32}\.(webp|png)$"):
                    new[]{"Fontin-Regular.ttf","Fontin-Bold.ttf","Fontin-SmallCaps.ttf","ReadMe.txt"}.Contains(name);
                if(valid&&!File.Exists(Path.Combine(target,name)))File.Copy(file,Path.Combine(target,name));
            }
        }
    }
    internal static void ReplaceFiles(string install, string stage) {
        string payload = Path.Combine(stage, "payload"), backup = Path.Combine(stage, "backup");
        Directory.CreateDirectory(backup);
        var saved = new List<string>();
        var applied = new List<string>();
        try {
            foreach (string name in Files) {
                string target = Path.Combine(install, name);
                if (File.Exists(target) || Directory.Exists(target)) {
                    Move(target, Path.Combine(backup, name));
                    saved.Add(name);
                }
            }
            foreach (string name in Files) {
                Move(Path.Combine(payload, name), Path.Combine(install, name));
                applied.Add(name);
            }
        } catch {
            foreach (string name in applied.AsEnumerable().Reverse()) Move(Path.Combine(install, name), Path.Combine(payload, name));
            foreach (string name in saved.AsEnumerable().Reverse()) Move(Path.Combine(backup, name), Path.Combine(install, name));
            throw;
        }
    }
    internal static void RestoreFiles(string install, string stage) {
        string payload=Path.Combine(stage,"payload"), backup=Path.Combine(stage,"backup");
        foreach(string name in Files) {
            string current=Path.Combine(install,name);
            if(File.Exists(current)||Directory.Exists(current))Move(current,Path.Combine(payload,name));
        }
        foreach(string name in Files) {
            string original=Path.Combine(backup,name);
            if(File.Exists(original)||Directory.Exists(original))Move(original,Path.Combine(install,name));
        }
    }
    static void Move(string from, string to) {
        if (Directory.Exists(from)) Directory.Move(from, to);
        else File.Move(from, to);
    }
}
