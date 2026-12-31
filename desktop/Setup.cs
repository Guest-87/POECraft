using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;

sealed class SetupWindow : Form {
    readonly TextBox root = new TextBox();
    readonly Label destination = new Label(), status = new Label();
    readonly CheckBox start = new CheckBox(), desktop = new CheckBox();
    readonly Button browse = new Button(), install = new Button();
    string installed;
    bool installing;
    static readonly Color Gold=Color.FromArgb(231,194,127), Panel=Color.FromArgb(34,28,21);
    [STAThread] static void Main() {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new SetupWindow());
    }
    internal SetupWindow() {
        Icon=System.Drawing.Icon.ExtractAssociatedIcon(typeof(SetupWindow).Assembly.Location);
        Text="POECraft · Windows 安裝程式";
        ClientSize=new Size(600,398);
        MinimumSize=new Size(616,437);
        MaximizeBox=false;
        FormBorderStyle=FormBorderStyle.FixedDialog;
        StartPosition=FormStartPosition.CenterScreen;
        BackColor=Color.FromArgb(18,16,13);ForeColor=Color.FromArgb(230,222,207);
        Font=new Font("Microsoft JhengHei UI",10f);
        var title=LabelAt("POECraft",24,20,525,40);
        title.Font=new Font(Font.FontFamily,22f,FontStyle.Bold);title.ForeColor=Gold;
        LabelAt("台服做裝模擬器 · 版本 v"+UpdatePackage.Current,27,64,540,26);
        LabelAt("安裝根目錄",27,112,540,25).ForeColor=Gold;
        root.SetBounds(27,143,432,32);
        root.Text=InstallerMaintenance.DefaultRoot;
        root.BackColor=Panel;root.ForeColor=ForeColor;Controls.Add(root);
        ButtonAt(browse,"瀏覽…",468,140,105,36);
        browse.Click+=(s,e)=>{
            using(var folder=new FolderBrowserDialog{Description="選擇 POECraft 安裝根目錄",SelectedPath=root.Text,ShowNewFolderButton=true})
                if(folder.ShowDialog(this)==DialogResult.OK)root.Text=folder.SelectedPath;
        };
        destination.SetBounds(27,186,546,60);destination.ForeColor=Gold;Controls.Add(destination);
        root.TextChanged+=(s,e)=>ShowDestination();ShowDestination();
        start.Text="建立開始選單捷徑";start.Checked=true;start.SetBounds(27,242,255,30);Controls.Add(start);
        desktop.Text="建立桌面捷徑";desktop.SetBounds(310,242,255,30);Controls.Add(desktop);
        status.SetBounds(27,286,546,62);
        status.Text="安裝與更新會沿用原本的書籤與本機設定。\n需要 .NET Framework 4.8 及 WebView2 Runtime。";
        Controls.Add(status);
        var cancel=new Button();ButtonAt(cancel,"取消",329,350,110,36);cancel.Click+=(s,e)=>Close();
        ButtonAt(install,"安裝 POECraft",446,350,127,36);install.BackColor=Color.FromArgb(103,74,35);
        install.Click+=Install;
        AcceptButton=install;
        FormClosing+=(s,e)=>{if(installing)e.Cancel=true;};
    }
    Label LabelAt(string text,int x,int y,int w,int h){
        var label=new Label{Text=text};label.SetBounds(x,y,w,h);Controls.Add(label);return label;
    }
    void ButtonAt(Button button,string text,int x,int y,int w,int h){
        button.Text=text;button.SetBounds(x,y,w,h);button.FlatStyle=FlatStyle.Flat;
        button.FlatAppearance.BorderColor=Color.FromArgb(129,100,60);button.BackColor=Panel;button.ForeColor=Gold;Controls.Add(button);
    }
    void ShowDestination(){
        try{destination.Text="將安裝至\n"+InstallerMaintenance.Destination(root.Text.Trim());}
        catch{destination.Text="請輸入有效的完整路徑。";}
    }
    async void Install(object sender,EventArgs e) {
        if(installed!=null){
            try{Process.Start(new ProcessStartInfo(Path.Combine(installed,"POECraft.exe")){WorkingDirectory=installed,UseShellExecute=true});Close();}
            catch(Exception error){status.Text=error.Message;}
            return;
        }
        string location=root.Text.Trim();
        installing=true;
        install.Enabled=browse.Enabled=root.Enabled=false;
        status.Text="正在解壓並驗證安裝套件…";
        try{
            installed=await Task.Run(()=>SetupPackage.Install(location));
            string note="";
            try{
                InstallerMaintenance.Register(installed);
                if(start.Checked)InstallerMaintenance.Shortcut(Environment.GetFolderPath(Environment.SpecialFolder.Programs),installed);
                if(desktop.Checked)InstallerMaintenance.Shortcut(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),installed);
                InstallerMaintenance.Consolidate(installed);
            }catch(Exception error){note="\n捷徑或解除安裝資訊未能完整登錄："+error.Message;}
            status.Text="安裝完成，可直接開啟程式。"+note;
            install.Text="開啟 POECraft";install.Enabled=true;
            start.Enabled=desktop.Enabled=false;
        }catch(Exception error){
            installed=null;status.Text="安裝失敗："+error.Message;
            install.Enabled=browse.Enabled=root.Enabled=true;
        }finally{installing=false;}
    }
}
