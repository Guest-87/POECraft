using System;
using System.IO;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Windows.Forms;

sealed class ImportHotkey {
    internal const uint Alt=1, Control=2, Shift=4, NoRepeat=0x4000;
    internal readonly uint Modifiers, Key;
    internal static readonly ImportHotkey Default=new ImportHotkey(Control,(uint)Keys.N);
    ImportHotkey(uint modifiers,uint key){Modifiers=modifiers;Key=key;}
    internal static bool TryCreate(uint modifiers,uint key,out ImportHotkey hotkey,out string error){
        hotkey=null;
        if((modifiers&~7u)!=0){error="Windows 鍵組合由系統保留，請使用 Ctrl、Alt 或 Shift。";return false;}
        if(key==(uint)Keys.F12){error="F12 是 Windows 除錯保留鍵，請選擇其他快捷鍵。";return false;}
        if(modifiers==(Control|Alt)&&key==(uint)Keys.C){error="Ctrl+Alt+C 是遊戲進階複製指令，請選擇其他匯入快捷鍵。";return false;}
        if(!SupportedKey(key)){error="請按下可註冊的鍵盤按鍵，例如 Ctrl+Shift+F8。";return false;}
        hotkey=new ImportHotkey(modifiers,key);error=null;return true;
    }
    static bool SupportedKey(uint key){
        return key>=0x30&&key<=0x39||key>=0x41&&key<=0x5A||
            key>=0x60&&key<=0x6F||key>=0x70&&key<=0x87||
            key>=0xBA&&key<=0xC0||key>=0xDB&&key<=0xDF||key==0xE2||
            key==0x08||key==0x09||key==0x0D||key==0x1B||key==0x20||
            key>=0x21&&key<=0x28||key==0x2D||key==0x2E;
    }
    internal string Label {
        get{
            string result="";
            if((Modifiers&Control)!=0)result+="Ctrl+";
            if((Modifiers&Alt)!=0)result+="Alt+";
            if((Modifiers&Shift)!=0)result+="Shift+";
            return result+KeyLabel(Key);
        }
    }
    static string KeyLabel(uint key){
        if(key>=0x30&&key<=0x39||key>=0x41&&key<=0x5A)return ((char)key).ToString();
        if(key>=0x60&&key<=0x69)return "Num"+(key-0x60);
        if(key>=0x70&&key<=0x87)return "F"+(key-0x70+1);
        switch(key){
            case 0x08:return "Backspace";case 0x09:return "Tab";case 0x0D:return "Enter";
            case 0x1B:return "Esc";case 0x20:return "Space";case 0x21:return "Page Up";case 0x22:return "Page Down";
            case 0x23:return "End";case 0x24:return "Home";case 0x25:return "Left";case 0x26:return "Up";
            case 0x27:return "Right";case 0x28:return "Down";case 0x2D:return "Insert";case 0x2E:return "Delete";
            case 0x6A:return "Num *";case 0x6B:return "Num +";case 0x6C:return "Num Separator";
            case 0x6D:return "Num -";case 0x6E:return "Num .";case 0x6F:return "Num /";
            case 0xBA:return ";";case 0xBB:return "=";case 0xBC:return ",";case 0xBD:return "-";
            case 0xBE:return ".";case 0xBF:return "/";case 0xC0:return "~";case 0xDB:return "[";
            case 0xDC:return "\\";case 0xDD:return "]";case 0xDE:return "'";case 0xE2:return "OEM 102";
            default:return ((Keys)key).ToString();
        }
    }
    internal bool Same(ImportHotkey other){return other!=null&&Modifiers==other.Modifiers&&Key==other.Key;}
    internal bool MatchesMessage(IntPtr value){
        uint message=unchecked((uint)value.ToInt64());
        return (message&0xFFFF&7u)==Modifiers&&(message>>16)==Key;
    }
    internal bool Released(Func<int,bool> down){
        return !down((int)Key)&&!down(17)&&!down(18)&&!down(16)&&!down(91)&&!down(92);
    }
    internal static ImportHotkey Load(string path){
        try{
            string[] parts=File.ReadAllText(path).Trim().Split(',');
            uint mods,key;ImportHotkey hotkey;string error;
            if(parts.Length==2&&uint.TryParse(parts[0],out mods)&&uint.TryParse(parts[1],out key)&&TryCreate(mods,key,out hotkey,out error))return hotkey;
        }catch{}
        return Default;
    }
    internal void Save(string path){
        Directory.CreateDirectory(Path.GetDirectoryName(path));
        string temp=path+"."+Guid.NewGuid().ToString("N")+".tmp";
        try{
            File.WriteAllText(temp,Modifiers.ToString(CultureInfo.InvariantCulture)+","+Key.ToString(CultureInfo.InvariantCulture));
            if(File.Exists(path))File.Replace(temp,path,null);else File.Move(temp,path);
        }finally{if(File.Exists(temp))File.Delete(temp);}
    }
}

static class HotkeyRegistration {
    [DllImport("user32.dll",SetLastError=true)] static extern bool RegisterHotKey(IntPtr window,int id,uint mods,uint key);
    [DllImport("user32.dll",SetLastError=true)] static extern bool UnregisterHotKey(IntPtr window,int id);
    internal static bool Register(IntPtr window,int id,ImportHotkey hotkey,out int error){
        bool ok=RegisterHotKey(window,id,hotkey.Modifiers|ImportHotkey.NoRepeat,hotkey.Key);
        error=ok?0:Marshal.GetLastWin32Error();
        return ok;
    }
    internal static void Unregister(IntPtr window,int id){UnregisterHotKey(window,id);}
    internal static string ErrorText(ImportHotkey hotkey,int error){
        return error==1409?hotkey.Label+" 已被其他快捷鍵占用。":hotkey.Label+" 無法註冊（Windows "+error+"），可能為系統保留或已被占用。";
    }
    internal static string Probe(IntPtr window,int id,ImportHotkey hotkey){
        int error;
        if(!Register(window,id,hotkey,out error))return ErrorText(hotkey,error);
        Unregister(window,id);
        return null;
    }
}
