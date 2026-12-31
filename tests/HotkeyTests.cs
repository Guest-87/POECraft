using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

static class HotkeyTests {
    static void Assert(bool ok,string name){if(!ok)throw new Exception(name);}
    static ImportHotkey Make(uint mods,uint key){
        ImportHotkey value;string error;
        if(!ImportHotkey.TryCreate(mods,key,out value,out error))throw new Exception(error);
        return value;
    }
    [STAThread] static void Main(string[] args){
        string path=Path.Combine(args[0],"import-hotkey.txt");
        Assert(ImportHotkey.Load(path).Same(ImportHotkey.Default),"default");
        var custom=Make(ImportHotkey.Control|ImportHotkey.Shift,(uint)Keys.F8);
        Assert(custom.Label=="Ctrl+Shift+F8","label");
        custom.Save(path);
        Assert(ImportHotkey.Load(path).Same(custom),"persisted");
        var alt=Make(ImportHotkey.Alt,(uint)Keys.D);
        alt.Save(path);
        Assert(ImportHotkey.Load(path).Same(alt),"atomic replacement");
        File.WriteAllText(path,"invalid");
        Assert(ImportHotkey.Load(path).Same(ImportHotkey.Default),"corrupt config fallback");
        ImportHotkey rejected;string error;
        Assert(!ImportHotkey.TryCreate(3,(uint)Keys.C,out rejected,out error),"copy combo excluded");
        Assert(!ImportHotkey.TryCreate(0,(uint)Keys.F12,out rejected,out error),"Windows F12 reserve");
        Assert(!ImportHotkey.TryCreate(8,(uint)Keys.D,out rejected,out error),"Windows modifier reserve");
        Assert(Make(0,(uint)Keys.F8).Label=="F8","single function key");
        Assert(custom.MatchesMessage(new IntPtr((long)((custom.Key<<16)|custom.Modifiers))),"WM_HOTKEY filter");
        Assert(!custom.MatchesMessage(new IntPtr((long)((97u<<16)|custom.Modifiers))),"stale message ignored");
        var pressed=new HashSet<int>{(int)Keys.F8};
        Assert(!custom.Released(pressed.Contains),"wait for actual chosen key");
        pressed.Clear();pressed.Add(16);
        Assert(!custom.Released(pressed.Contains),"wait for modifiers");
        pressed.Clear();
        Assert(custom.Released(pressed.Contains),"release complete");
        using(var owner=new Form())using(var checker=new Form()){
            ImportHotkey occupied=null;
            int nativeError;
            for(uint vk=(uint)Keys.F13;vk<=(uint)Keys.F24;vk++){
                var test=Make(7,vk);
                if(HotkeyRegistration.Register(owner.Handle,1,test,out nativeError)){occupied=test;break;}
            }
            Assert(occupied!=null,"could not reserve test key");
            try{
                Assert(HotkeyRegistration.Probe(checker.Handle,2,occupied)!=null,"real Windows occupied detection");
                using(var dialog=new HotkeyDialog(ImportHotkey.Default,key=>HotkeyRegistration.Probe(checker.Handle,2,key))){
                    // Exercise the same WinForms recording path as key messages.
                    var method=typeof(HotkeyDialog).GetMethod("ProcessCmdKey",BindingFlags.Instance|BindingFlags.NonPublic);
                    Keys data=(Keys)occupied.Key|Keys.Control|Keys.Shift|Keys.Alt;
                    Message message=Message.Create(dialog.Handle,0x100,(IntPtr)occupied.Key,IntPtr.Zero);
                    Assert((bool)method.Invoke(dialog,new object[]{message,data}),"key detected");
                    Assert(dialog.Candidate==null,"occupied not accepted");
                    HotkeyRegistration.Unregister(owner.Handle,1);
                    Assert(HotkeyRegistration.Probe(checker.Handle,2,occupied)==null,"released key usable");
                    Assert((bool)method.Invoke(dialog,new object[]{message,data}),"record released key");
                    Assert(dialog.Candidate.Same(occupied),"detected actual combo");
                    dialog.StartPosition=FormStartPosition.Manual;
                    dialog.Location=new Point(-10000,-10000);
                    dialog.Show();Application.DoEvents();
                    using(var image=new Bitmap(dialog.Width,dialog.Height)){
                        dialog.DrawToBitmap(image,new Rectangle(0,0,image.Width,image.Height));
                        image.Save(Path.Combine(args[0],"hotkey-preview.png"));
                    }
                }
            }finally{HotkeyRegistration.Unregister(owner.Handle,1);}
        }
        Console.WriteLine("PASS configurable keyboard detection, live Windows occupancy probe, release checks and persisted preferences");
    }
}
