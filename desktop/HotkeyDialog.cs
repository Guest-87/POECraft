using System;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Windows.Forms;

sealed class HotkeyDialog : Form {
    readonly Func<ImportHotkey,string> probe;
    readonly Label keys=new Label(), status=new Label();
    readonly Button record=new Button(), save=new Button();
    bool recording=true;
    internal ImportHotkey Candidate{get;private set;}
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
    internal HotkeyDialog(ImportHotkey current,Func<ImportHotkey,string> probe){
        this.probe=probe;
        Icon=System.Drawing.Icon.ExtractAssociatedIcon(typeof(HotkeyDialog).Assembly.Location);
        Text="設定匯入快捷鍵";
        ClientSize=new Size(470,254);
        FormBorderStyle=FormBorderStyle.FixedDialog;
        MinimizeBox=MaximizeBox=false;
        StartPosition=FormStartPosition.CenterParent;
        BackColor=Color.FromArgb(22,19,15);
        ForeColor=Color.FromArgb(229,216,191);
        Font=new Font("Microsoft JhengHei UI",10);
        KeyPreview=true;
        var heading=new Label{Text="按下想使用的快捷鍵",ForeColor=Color.FromArgb(230,193,126),Font=new Font(Font.FontFamily,15,FontStyle.Bold)};
        heading.SetBounds(20,15,430,36);Controls.Add(heading);
        keys.Text="等待按鍵…（目前 "+current.Label+"）";
        keys.TextAlign=ContentAlignment.MiddleCenter;
        keys.BackColor=Color.FromArgb(40,33,23);
        keys.SetBounds(20,57,430,51);Controls.Add(keys);
        status.Text="會檢查 Windows 快捷鍵是否占用。Esc 取消錄入。";
        status.SetBounds(20,117,430,52);Controls.Add(status);
        var note=new Label{Text="檢查涵蓋 Windows 全域註冊，遊戲內部按鍵綁定需另外確認。",ForeColor=Color.FromArgb(172,159,138)};
        note.SetBounds(20,174,430,30);Controls.Add(note);
        AddButton(record,"重新錄入",20,211,134);
        record.Click+=(s,e)=>BeginRecording();
        var cancel=new Button();AddButton(cancel,"取消",243,211,96);
        cancel.Click+=(s,e)=>{DialogResult=DialogResult.Cancel;Close();};
        AddButton(save,"儲存",347,211,103);save.Enabled=false;
        save.Click+=(s,e)=>{
            if(Candidate==null)return;
            string error=probe(Candidate);
            if(error!=null){status.Text=error;save.Enabled=false;return;}
            DialogResult=DialogResult.OK;Close();
        };
        CancelButton=cancel;AcceptButton=save;
        Shown+=(s,e)=>record.Focus();
    }
    void AddButton(Button button,string text,int x,int y,int width){
        button.Text=text;button.SetBounds(x,y,width,31);
        button.BackColor=Color.FromArgb(47,37,24);button.ForeColor=ForeColor;
        button.FlatStyle=FlatStyle.Flat;button.FlatAppearance.BorderColor=Color.FromArgb(135,105,60);
        Controls.Add(button);
    }
    void BeginRecording(){
        recording=true;Candidate=null;save.Enabled=false;
        keys.Text="等待按鍵…";status.Text="請按下快捷鍵。";
        record.Focus();
    }
    internal bool Record(Keys keyData,bool winHeld){
        var key=keyData&Keys.KeyCode;
        if(key==Keys.ControlKey||key==Keys.ShiftKey||key==Keys.Menu||key==Keys.LControlKey||
           key==Keys.RControlKey||key==Keys.LShiftKey||key==Keys.RShiftKey||key==Keys.LMenu||
           key==Keys.RMenu||key==Keys.LWin||key==Keys.RWin)return true;
        if(key==Keys.Escape&&(keyData&Keys.Modifiers)==Keys.None){
            DialogResult=DialogResult.Cancel;Close();return true;
        }
        uint mods=0;
        if((keyData&Keys.Control)!=0)mods|=ImportHotkey.Control;
        if((keyData&Keys.Alt)!=0)mods|=ImportHotkey.Alt;
        if((keyData&Keys.Shift)!=0)mods|=ImportHotkey.Shift;
        if(winHeld)mods|=8;
        ImportHotkey candidate;string error;
        if(!ImportHotkey.TryCreate(mods,(uint)key,out candidate,out error)){
            Candidate=null;status.Text=error;save.Enabled=false;return true;
        }
        keys.Text=candidate.Label;
        error=probe(candidate);
        if(error!=null){Candidate=null;status.Text=error+" 請按其他組合。";save.Enabled=false;return true;}
        Candidate=candidate;recording=false;save.Enabled=true;
        status.Text="Windows 註冊測試通過，可以儲存。";
        return true;
    }
    protected override bool ProcessCmdKey(ref Message message,Keys keyData){
        if(recording)return Record(keyData,GetAsyncKeyState(91)<0||GetAsyncKeyState(92)<0);
        return base.ProcessCmdKey(ref message,keyData);
    }
    protected override void OnKeyDown(KeyEventArgs e){
        if(recording){Record(e.KeyData,GetAsyncKeyState(91)<0||GetAsyncKeyState(92)<0);e.Handled=e.SuppressKeyPress=true;}
        base.OnKeyDown(e);
    }
}
