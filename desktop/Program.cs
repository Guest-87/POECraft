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
    bool registered, busy, fetching, fetchingHistory;
    [STAThread] static void Main() {
        ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
        Application.EnableVisualStyles();
        Application.Run(new CraftWindow());
    }
    CraftWindow() {
        Text="POECraft  ·  台服做裝工作台";
        MinimumSize=new Size(940,680);
        Size=new Size(1360,860);
        StartPosition=FormStartPosition.CenterScreen;
        BackColor=Color.FromArgb(14,18,22);
        Controls.Add(view);
        Shown+=Start;
        FormClosing+=(o,e)=>{poll.Stop();if(registered) UnregisterHotKey(Handle,1);};
    }
    async void Start(object sender,EventArgs args) {
        try {
            string data=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"POECraft","Browser");
#if SMOKE
            data=Path.GetFullPath(Path.Combine(Application.StartupPath,"..","smoke-browser"));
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
            core.Navigate(Page);
            poll.Tick+=(o,e)=>{
                bool game=Game(GetForegroundWindow());
                if(game && !registered) {
                    registered=RegisterHotKey(Handle,1,0x4002,78);
                    if(!registered){Send("error","Ctrl+N 已被占用，請手動貼上");poll.Stop();}
                } else if(!game && registered){UnregisterHotKey(Handle,1);registered=false;}
            };
            #if !SMOKE
            poll.Start();
#endif
        } catch(Exception ex){MessageBox.Show("請檢查 WebView2 Runtime\n"+ex.Message);Close();}
    }
    void Send(string type,string value){
        if(!IsDisposed && view.CoreWebView2!=null)view.CoreWebView2.PostWebMessageAsString(type+"\n"+value);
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
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr h,int id,uint mods,uint key);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr h,int id);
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
        if(m.Msg==0x312 && m.WParam.ToInt32()==1 && !busy) CaptureItem();
        base.WndProc(ref m);
    }
    async void CaptureItem(){
        IntPtr game=GetForegroundWindow();
        if(!Game(game))return;
        busy=true;
        try{
            for(int i=0;i<75;i++){
                if(GetAsyncKeyState(17)>=0 && GetAsyncKeyState(18)>=0 && GetAsyncKeyState(78)>=0 && GetAsyncKeyState(16)>=0)break;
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
