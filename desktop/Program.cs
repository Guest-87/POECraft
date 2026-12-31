using System;
using System.IO;
using System.Net;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Net.Http;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;

class CraftWindow : Form {
    readonly WebView2 view = new WebView2 { Dock=DockStyle.Fill };
    readonly Timer poll = new Timer { Interval=160 };
    const string Page="https://poecraft.invalid/index.html";
    bool registered, busy, fetching, fetchingHistory, checkingUpdate, installingUpdate, cachingAssets;
    UpdatePackage.Release availableUpdate;
    readonly string hotkeyPath;
    ImportHotkey importHotkey;
    readonly MarketClient market=new MarketClient(UpdatePackage.Current.ToString());
    readonly PobClient pob=new PobClient(UpdatePackage.Current.ToString());
    bool editingHotkey;
    DateTime nextHotkeyAttempt;
    string lastHotkeyError;
    [STAThread] static void Main() {
        ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
        Application.EnableVisualStyles();
#if !SMOKE
        // A pre-0.0.8 updater replaces files in its original directory.
        // Consolidate its managed shortcuts and older installations on launch.
        try{InstallerMaintenance.Consolidate(Application.StartupPath);}catch{}
#endif
        Application.Run(new CraftWindow());
    }
    CraftWindow() {
        hotkeyPath=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"POECraft","import-hotkey.txt");
#if SMOKE
        hotkeyPath=Path.GetFullPath(Path.Combine(Application.StartupPath,"..","smoke-hotkey-"+Guid.NewGuid().ToString("N")+".txt"));
#endif
        importHotkey=ImportHotkey.Load(hotkeyPath);
        Icon=System.Drawing.Icon.ExtractAssociatedIcon(typeof(CraftWindow).Assembly.Location);
        Text="POECraft v"+UpdatePackage.Current+"  ·  台服做裝工作台";
        MinimumSize=new Size(940,680);
        Size=new Size(1360,860);
        StartPosition=FormStartPosition.CenterScreen;
        BackColor=Color.FromArgb(14,18,22);
        Controls.Add(view);
        Shown+=Start;
        FormClosing+=(o,e)=>{poll.Stop();ReleaseHotkey();market.Dispose();pob.Dispose();};
    }
    async void Start(object sender,EventArgs args) {
        try {
            string data=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"POECraft","Browser");
#if SMOKE
            data=Path.GetFullPath(Path.Combine(Application.StartupPath,"..","smoke-browser-"+Guid.NewGuid().ToString("N")));
#endif
            var env=await CoreWebView2Environment.CreateAsync(null,data);
            await view.EnsureCoreWebView2Async(env);
            var core=view.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping("poecraft.invalid",Path.Combine(Application.StartupPath,"web"),CoreWebView2HostResourceAccessKind.Deny);
            core.NavigationStarting+=(o,e)=>e.Cancel=e.Uri!=Page;
            core.NewWindowRequested+=(o,e)=>e.Handled=true;
            core.WebMessageReceived+=(o,e)=>{
                if(e.Source!=Page)return;
                string msg=e.TryGetWebMessageAsString();
                if(msg=="paste") {try {Send("item",Clipboard.GetText());}catch{Send("error","剪貼簿忙碌，請重試");}}
                if(msg=="rates") Rates();
                if(msg=="openMarket") OpenMarket();
                if(msg.StartsWith("marketQuery\n")) QueryMarket(msg.Substring(12));
                if(msg.StartsWith("pobFetch\n")) FetchPob(msg.Substring(9));
                if(msg=="updateCheck") CheckUpdate();
                if(msg=="updateInstall") InstallUpdate();
                if(msg=="assetCache") CacheAssets();
                if(msg=="hotkeyRecord") EditHotkey();
                if(msg=="hotkeyReset") SetHotkey(ImportHotkey.Default);
                if(msg=="hotkeyCheck") ReportHotkeyCheck();
                if(msg.StartsWith("historyRates\n")) HistoryRates(msg.Substring(13));
            };
            #if SMOKE
            core.WebMessageReceived+=async (o,e)=>{
                string result=e.TryGetWebMessageAsString();
                if(!result.StartsWith("test:"))return;
                File.WriteAllText("build/smoke.txt",result);
                using(var file=File.Create("build/preview.png"))
                    await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
                Environment.ExitCode=result.StartsWith("test:PASS")?0:1;
                Close();
            };
            core.NavigationCompleted+=async (o,e)=>await core.ExecuteScriptAsync(File.ReadAllText("tests/smoke.js"));
            var timeout=new Timer{Interval=120000};
            timeout.Tick+=(o,e)=>{Environment.ExitCode=2;Close();};
            timeout.Start();
#endif
#if !SMOKE
            core.NavigationCompleted+= (o,e)=>{
                if(e.IsSuccess){
                    Send("updateVersion","v"+UpdatePackage.Current);
                    SendHotkey();
                    CheckUpdate();
                    CacheAssets();
                }
            };
#else
            core.NavigationCompleted+=(o,e)=>{Send("updateVersion","v"+UpdatePackage.Current);SendHotkey();};
#endif
            core.Navigate(Page);
            poll.Tick+=(o,e)=>PollHotkey();
            #if !SMOKE
            poll.Start();
#endif
        } catch(Exception ex){MessageBox.Show("請檢查 WebView2 Runtime\n"+ex.Message);Close();}
    }
    void Send(string type,string value){
        if(!IsDisposed && view.CoreWebView2!=null)view.CoreWebView2.PostWebMessageAsString(type+"\n"+value);
    }
    // 只以預設瀏覽器開啟固定的台服官方市集首頁，不接受網頁傳入的網址。
    void OpenMarket(){
        try{Process.Start(new ProcessStartInfo("https://pathofexile.tw/trade2"){UseShellExecute=true});}
        catch{Send("error","無法開啟瀏覽器，請自行前往台服官方市集");}
    }
    async void QueryMarket(string request){Send("marketReply",await market.Handle(request));}
    async void FetchPob(string request){Send("pobReply",await pob.Handle(request));}
    void SendHotkey(){
        Send("hotkeyValue",importHotkey.Label);
        Send("hotkeyStatus","遊戲在前景時啟用，離開遊戲即解除註冊。");
    }
    void ReleaseHotkey(){
        if(registered){HotkeyRegistration.Unregister(Handle,1);registered=false;}
    }
    string ProbeHotkey(ImportHotkey candidate){
        if(registered&&importHotkey.Same(candidate))return null;
        return HotkeyRegistration.Probe(Handle,2,candidate);
    }
    void ReportHotkeyCheck(){
        string error=ProbeHotkey(importHotkey);
        Send("hotkeyStatus",error??(importHotkey.Label+" 可註冊，Windows 占用檢查通過。"));
    }
    void SetHotkey(ImportHotkey candidate){
        if(candidate==null)return;
        string error=ProbeHotkey(candidate);
        if(error!=null){Send("hotkeyStatus",error+" 原設定保留。");return;}
        try{
            candidate.Save(hotkeyPath);
            ReleaseHotkey();
            importHotkey=candidate;
            nextHotkeyAttempt=DateTime.MinValue;
            lastHotkeyError=null;
            Send("hotkeyValue",importHotkey.Label);
            Send("hotkeyStatus","已儲存 "+importHotkey.Label+"，Windows 占用檢查通過。");
        }catch(Exception ex){Send("hotkeyStatus","無法儲存快捷鍵，原設定保留："+ex.Message);}
    }
    void EditHotkey(){
        if(editingHotkey||busy)return;
        editingHotkey=true;
        ReleaseHotkey();
        try{
            using(var dialog=new HotkeyDialog(importHotkey,ProbeHotkey)){
                if(dialog.ShowDialog(this)==DialogResult.OK)SetHotkey(dialog.Candidate);
            }
        }finally{editingHotkey=false;nextHotkeyAttempt=DateTime.MinValue;}
    }
    void PollHotkey(){
        bool game=!editingHotkey&&Game(GetForegroundWindow());
        if(!game){ReleaseHotkey();nextHotkeyAttempt=DateTime.MinValue;return;}
        if(registered||DateTime.UtcNow<nextHotkeyAttempt)return;
        int error;
        registered=HotkeyRegistration.Register(Handle,1,importHotkey,out error);
        if(registered){
            if(lastHotkeyError!=null)Send("hotkeyStatus",importHotkey.Label+" 已可使用。");
            lastHotkeyError=null;
        }else{
            nextHotkeyAttempt=DateTime.UtcNow.AddSeconds(3);
            string message=HotkeyRegistration.ErrorText(importHotkey,error)+" 可在設定更換快捷鍵。";
            if(message!=lastHotkeyError){lastHotkeyError=message;Send("hotkeyStatus",message);Send("hotkeyNotice",message);}
        }
    }
    async void CheckUpdate(){
        if(checkingUpdate||installingUpdate)return;
        checkingUpdate=true;
        availableUpdate=null;
        Send("updateState","checking\n正在檢查 GitHub 最新正式版…");
        try{
            availableUpdate=await UpdatePackage.Latest();
            if(availableUpdate==null)Send("updateState","current\n已是最新版本 v"+UpdatePackage.Current);
            else Send("updateState","available\n可更新至 v"+availableUpdate.Version);
        }catch(Exception ex){Send("updateState","error\n檢查更新失敗："+ex.Message);}
        finally{checkingUpdate=false;}
    }
    async void CacheAssets(){
        if(cachingAssets||installingUpdate)return;
        cachingAssets=true;
        Send("assetState","正在檢查本機圖示及字型…");
        try{
            int failed=await LocalAssets.Fetch(Path.Combine(Application.StartupPath,"web"),s=>Send("assetState",s),name=>Send("assetReady",name),map=>Send("assetMap",map));
            Send("assetState",failed==0?"本機圖示與字型已備妥。":"部分素材下載失敗（"+failed+" 項），可按下載重試。");
        }catch(Exception ex){Send("assetState","素材下載失敗："+ex.Message);}
        finally{cachingAssets=false;}
    }
    async void InstallUpdate(){
        if(installingUpdate||checkingUpdate||availableUpdate==null)return;
        if(cachingAssets){Send("updateState","available\n本機素材正在處理，完成後即可更新。");return;}
        var release=availableUpdate;
        installingUpdate=true;
        string install=Application.StartupPath;
        try{
            // The helper must run from a separate file because Windows locks running executables.
            string stage=Path.Combine(install,".poecraft-update-"+Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(stage);
            string archive=Path.Combine(stage,"update.zip"),payload=Path.Combine(stage,"payload");
            await UpdatePackage.Download(release,archive,s=>Send("updateState","installing\n"+s));
            Send("updateState","installing\n正在驗證並解壓更新…");
            await Task.Run(()=>UpdatePackage.Extract(archive,payload,release.Version));
            await Task.Run(()=>UpdatePackage.KeepLocalAssets(install,payload));
            if(MessageBox.Show(this,"已驗證 v"+release.Version+" 更新套件。\n現在重啟以完成更新？未儲存的模擬進度將結束，書籤會保留。",
                "POECraft 更新",MessageBoxButtons.OKCancel,MessageBoxIcon.Information)!=DialogResult.OK){
                Send("updateState","available\n更新已取消，可稍後重新下載。");return;
            }
            string helper=Path.Combine(stage,"POECraft.Update.exe");
            File.Copy(Path.Combine(install,"POECraft.Update.exe"),helper);
            var process=Process.Start(new ProcessStartInfo(helper){
                WorkingDirectory=stage,UseShellExecute=false,
                Arguments="\""+install+"\" "+Process.GetCurrentProcess().Id+" "+release.Version
            });
            if(process==null)throw new InvalidOperationException("無法啟動更新程式。");
            process.Dispose();
            Close();
        }catch(Exception ex){Send("updateState","available\n更新失敗，原版本仍可使用："+ex.Message);}
        finally{installingUpdate=false;}
    }
    async void Rates(){
        if(fetching)return;
        fetching=true;
        try{
            using(var client=new HttpClient{Timeout=TimeSpan.FromSeconds(30),MaxResponseContentBufferSize=2500000}){
                client.DefaultRequestHeaders.UserAgent.ParseAdd("POECraft/0.1");
                var html=await client.GetStringAsync("https://poe2db.tw/tw/Economy_exalted");
                Send("rates",html);
                try{Send("divineRates",await client.GetStringAsync("https://poe2db.tw/tw/Economy_divine"));}
                catch{Send("divineRates","");}
            }
        }catch{Send("error","行情連線失敗，請手動輸入匯率");}
        finally{fetching=false;}
    }
    async void HistoryRates(string request){
        if(fetchingHistory)return;
        fetchingHistory=true;
        try{
            var slugs=request.Split(new[]{'\n'},StringSplitOptions.RemoveEmptyEntries);
            if(slugs.Length>256)throw new Exception("Too many history pages");
            using(var client=new HttpClient{Timeout=TimeSpan.FromSeconds(12),MaxResponseContentBufferSize=2500000}){
                client.DefaultRequestHeaders.UserAgent.ParseAdd("POECraft/0.1");
                for(int offset=0;offset<slugs.Length;offset+=4){
                    var tasks=new System.Collections.Generic.List<Task>();
                    for(int index=offset;index<Math.Min(offset+4,slugs.Length);index++){
                        string slug=slugs[index];
                        if(!Regex.IsMatch(slug,@"^[A-Za-z0-9][A-Za-z0-9_\-()]{0,100}$"))continue;
                        tasks.Add(FetchHistoryPage(client,slug));
                    }
                    await Task.WhenAll(tasks);
                }
            }
        }catch{ }
        finally{fetchingHistory=false;Send("historyComplete","");}
    }
    async Task FetchHistoryPage(HttpClient client,string slug){
        try{Send("historyRate",slug+"\n"+await client.GetStringAsync("https://poe2db.tw/tw/"+Uri.EscapeDataString(slug)));}
        catch{ }
    }
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern IntPtr GetClipboardOwner();
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
    [DllImport("user32.dll")] static extern uint GetClipboardSequenceNumber();
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
    [DllImport("user32.dll")] static extern uint SendInput(uint count,Input[] keys,int size);
    [StructLayout(LayoutKind.Explicit,Size=40)] struct Input {
        [FieldOffset(0)] public uint type;
        [FieldOffset(8)] public ushort key;
        [FieldOffset(12)] public uint flags;
    }
    static uint Pid(IntPtr h){uint id;GetWindowThreadProcessId(h,out id);return id;}
    static bool Game(IntPtr h){
        try{using(var p=Process.GetProcessById((int)Pid(h))){
            return Regex.IsMatch(p.ProcessName,@"^PathOfExile2(?:[_-]?(?:x64|Steam|egs|kakao|kg|garena|tw))*$",RegexOptions.IgnoreCase)
                || (p.ProcessName.StartsWith("PathOfExile",StringComparison.OrdinalIgnoreCase) && Regex.IsMatch(p.MainWindowTitle,@"(?:Path\s*of\s*Exile|流亡黯道|PoE)\s*(?:2|II)\b",RegexOptions.IgnoreCase));
        }}catch{return false;}
    }
    protected override void WndProc(ref Message m){
        if(m.Msg==0x312 && m.WParam.ToInt32()==1 && registered&&!busy&&!editingHotkey&&importHotkey.MatchesMessage(m.LParam)) CaptureItem(importHotkey);
        base.WndProc(ref m);
    }
    async void CaptureItem(ImportHotkey trigger){
        IntPtr game=GetForegroundWindow();
        if(!Game(game))return;
        busy=true;
        try{
            for(int i=0;i<75;i++){
                if(trigger.Released(key=>GetAsyncKeyState(key)<0))break;
                if(i==74)throw new Exception();
                await Task.Delay(20);
            }
            uint before=GetClipboardSequenceNumber();
            int[] codes={17,18,67,67,18,17};
            var keys=new Input[6];
            for(int i=0;i<6;i++)keys[i]=new Input{type=1,key=(ushort)codes[i],flags=i<3?0u:2u};
            if(GetForegroundWindow()!=game || SendInput(6,keys,40)!=6)throw new Exception();
            for(int i=0;i<25;i++){
                await Task.Delay(40);
                if(GetForegroundWindow()!=game)throw new Exception();
                uint seq=GetClipboardSequenceNumber();
                if(seq==before)continue;
                var owner=GetClipboardOwner();
                if(owner!=IntPtr.Zero && Pid(owner)!=Pid(game))throw new Exception();
                string text;
                try{text=Clipboard.GetText();}catch{continue;}
                await Task.Delay(35);
                if(seq!=GetClipboardSequenceNumber() || GetForegroundWindow()!=game)continue;
                if(!Regex.IsMatch(text,@"(?m)^(?:稀有度|Rarity)\s*[:：]"))continue;
                Send("item",text);return;
            }
            throw new Exception();
        }catch{Send("error","未取得新裝備，原裝備未變更。請重試或手動貼上");}
        finally{busy=false;}
    }
}
