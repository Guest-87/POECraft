using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

static class InstallerTests {
    static void Assert(bool value,string message){if(!value)throw new Exception(message);}
    static object Get(object item,string name){return item.GetType().InvokeMember(name,BindingFlags.GetProperty,null,item,null);}
    static object Call(object item,string name,params object[] args){return item.GetType().InvokeMember(name,BindingFlags.InvokeMethod,null,item,args);}
    static object ReadShortcut(string folder,string file){
        object shell=Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application"));
        return Get(Call(Call(shell,"NameSpace",folder),"ParseName",file),"GetLink");
    }
    [STAThread] static void Main(string[] args){
        string setup=Path.GetFullPath(args[0]), root=Path.GetFullPath(args[1]);
        var assembly=Assembly.LoadFile(setup);
        var install=assembly.GetType("SetupPackage").GetMethod("Install",BindingFlags.Static|BindingFlags.NonPublic);
        var maintenance=assembly.GetType("InstallerMaintenance");
        var destination=maintenance.GetMethod("Destination",BindingFlags.Static|BindingFlags.NonPublic);
        var version=assembly.GetName().Version;
        string suffix=Path.Combine("POECraft","app");
        string expected=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),suffix);
        using(var form=(Form)Activator.CreateInstance(assembly.GetType("SetupWindow"),true)){
            var field=assembly.GetType("SetupWindow").GetField("root",BindingFlags.Instance|BindingFlags.NonPublic);
            var box=(TextBox)field.GetValue(form);
            Assert(box.Text==Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"default root");
            Assert((string)destination.Invoke(null,new object[]{box.Text})==expected,"default installation");
            box.Text=root;
            var label=(Label)assembly.GetType("SetupWindow").GetField("destination",BindingFlags.Instance|BindingFlags.NonPublic).GetValue(form);
            Assert(label.Text.Contains(Path.Combine(root,suffix)),"selected location shown");
            box.Text=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            form.StartPosition=FormStartPosition.Manual;
            form.Location=new Point(-10000,-10000);
            form.Show();Application.DoEvents();
            using(var image=new Bitmap(form.Width,form.Height)){
                form.DrawToBitmap(image,new Rectangle(0,0,image.Width,image.Height));
                image.Save(Path.Combine(root,"setup-preview.png"));
            }
        }
        string profile=Path.Combine(root,"POECraft","Browser");
        Directory.CreateDirectory(profile);
        File.WriteAllText(Path.Combine(profile,"bookmarks-probe"),"saved");
        string older=Path.Combine(root,"POECraft","v0.0.0");
        string olderCache=Path.Combine(older,"web","artwork-cache");
        Directory.CreateDirectory(olderCache);
        File.WriteAllText(Path.Combine(older,".poecraft-installed"),"POECraft");
        File.WriteAllText(Path.Combine(older,"POECraft.exe"),"old");
        string priorFile=new string('b',32)+".webp";
        File.WriteAllText(Path.Combine(olderCache,priorFile),"prior local cache");
        string installed=(string)install.Invoke(null,new object[]{root});
        Assert(File.ReadAllText(Path.Combine(installed,"web","artwork-cache",priorFile))=="prior local cache","previous version cache reused");
        Assert(installed==Path.Combine(root,suffix),"custom path");
        Assert(File.Exists(Path.Combine(installed,"POECraft.exe")),"installed executable");
        using(var executableIcon=Icon.ExtractAssociatedIcon(Path.Combine(installed,"POECraft.exe")))
        using(var setupIcon=Icon.ExtractAssociatedIcon(setup))
        using(var a=executableIcon.ToBitmap())
        using(var b=setupIcon.ToBitmap()){
            Assert(a.Size==b.Size&&a.GetPixel(a.Width/2,a.Height/2)==b.GetPixel(b.Width/2,b.Height/2),"matching installed and setup icons");
            Assert(a.GetPixel(a.Width/2,a.Height/2).R>100,"gold emblem embedded");
        }

        Assert(File.Exists(Path.Combine(installed,"POECraft.Uninstall.exe")),"installed uninstaller");
        Assert(File.Exists(Path.Combine(installed,"web","data.js")),"installed data");
        Assert(File.ReadAllText(Path.Combine(profile,"bookmarks-probe"))=="saved","profile preserved");
        string cache=Path.Combine(installed,"web","artwork-cache",new string('a',32)+".webp");
        File.WriteAllText(cache,"local cache");
        install.Invoke(null,new object[]{root});
        Assert(File.ReadAllText(cache)=="local cache","reinstall preserves artwork");
        Assert(File.ReadAllText(Path.Combine(profile,"bookmarks-probe"))=="saved","reinstall preserves profile");
        string shortcutFolder=Path.Combine(root,"shortcuts");
        maintenance.GetMethod("Shortcut",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{shortcutFolder,installed});
        maintenance.GetMethod("Shortcut",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{shortcutFolder,installed});
        Assert(Directory.GetFiles(shortcutFolder,"*.lnk").Length==1,"start menu shortcut");
        Assert(File.Exists(Path.Combine(shortcutFolder,"POECraft.lnk")),"stable shortcut name");
        // Shell.Application reads shortcuts independently of the installer code and,
        // unlike WScript.Shell, is not limited to the system ANSI code page.
        string executable=Path.Combine(installed,"POECraft.exe");
        object saved=ReadShortcut(shortcutFolder,"POECraft.lnk");
        Assert(String.Equals((string)Get(saved,"Path"),executable,StringComparison.OrdinalIgnoreCase),"shortcut target");
        Assert(String.Equals((string)Get(saved,"WorkingDirectory"),installed,StringComparison.OrdinalIgnoreCase),"shortcut working directory");
        Assert((string)Get(saved,"Description")=="POECraft \u53f0\u670d\u505a\u88dd\u5de5\u4f5c\u53f0","shortcut description");
        var icon=new object[]{null};
        var byRef=new ParameterModifier(1);byRef[0]=true;
        saved.GetType().InvokeMember("GetIconLocation",BindingFlags.InvokeMethod,null,saved,icon,new[]{byRef},null,null);
        Assert(String.Equals((string)icon[0],executable,StringComparison.OrdinalIgnoreCase),"shortcut custom icon");
        string legacy=Path.Combine(root,"POECraft","v0.0.7");Directory.CreateDirectory(legacy);
        File.Copy(Path.Combine(installed,"POECraft.exe"),Path.Combine(legacy,"POECraft.exe"));
        File.WriteAllText(Path.Combine(legacy,".poecraft-installed"),"POECraft");
        string unmanaged=Path.Combine(root,"POECraft","v0.0.1");Directory.CreateDirectory(unmanaged);
        File.WriteAllText(Path.Combine(unmanaged,"keep.txt"),"unmanaged");
        // An older version's shortcut collapses into the stable one.
        string shortcutPath=Path.Combine(shortcutFolder,"POECraft.lnk");
        File.Delete(shortcutPath);
        maintenance.GetMethod("Shortcut",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{shortcutFolder,legacy});
        File.Move(shortcutPath,Path.Combine(shortcutFolder,"POECraft v0.0.7.lnk"));
        maintenance.GetMethod("ConsolidateShortcuts",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{shortcutFolder,installed});
        Assert(Directory.GetFiles(shortcutFolder,"*.lnk").Length==1&&File.Exists(shortcutPath),"old shortcut replaced");
        Assert(String.Equals((string)Get(ReadShortcut(shortcutFolder,"POECraft.lnk"),"Path"),executable,StringComparison.OrdinalIgnoreCase),"replaced shortcut target");
        maintenance.GetMethod("Consolidate",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{installed});
        Assert(!Directory.Exists(legacy),"managed old version removed after install");
        Assert(File.Exists(Path.Combine(unmanaged,"keep.txt")),"unmanaged directory preserved");
        maintenance.GetMethod("RemoveShortcut",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{shortcutFolder,installed});
        Assert(Directory.GetFiles(shortcutFolder,"*.lnk").Length==0,"uninstall removes shortcut");
        string registryPath=(string)maintenance.GetMethod("RegistryPath",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{installed});
        maintenance.GetMethod("Register",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{installed});
        using(var key=Microsoft.Win32.Registry.CurrentUser.OpenSubKey(registryPath)){
            Assert(key!=null&&(string)key.GetValue("InstallLocation")==installed,"Windows installed app registration");
        }
        maintenance.GetMethod("Remove",BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,new object[]{installed});
        using(var key=Microsoft.Win32.Registry.CurrentUser.OpenSubKey(registryPath))Assert(key==null,"uninstall registration removed");
        Assert(!File.Exists(Path.Combine(installed,"POECraft.exe")),"uninstall removes app");
        Assert(File.ReadAllText(Path.Combine(profile,"bookmarks-probe"))=="saved","uninstall preserves profile");
        Console.WriteLine("PASS installer default/custom path, actual embedded package, shortcut, reinstall and profile preservation");
    }
}
