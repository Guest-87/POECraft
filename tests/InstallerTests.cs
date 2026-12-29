using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

static class InstallerTests {
    static void Assert(bool value,string message){if(!value)throw new Exception(message);}
    [STAThread] static void Main(string[] args){
        string setup=Path.GetFullPath(args[0]), root=Path.GetFullPath(args[1]);
        var assembly=Assembly.LoadFile(setup);
        var install=assembly.GetType("SetupPackage").GetMethod("Install",BindingFlags.Static|BindingFlags.NonPublic);
        var maintenance=assembly.GetType("InstallerMaintenance");
        var destination=maintenance.GetMethod("Destination",BindingFlags.Static|BindingFlags.NonPublic);
        var version=assembly.GetName().Version;
        string suffix=Path.Combine("POECraft","v"+version.ToString(3));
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
        Assert(Directory.GetFiles(shortcutFolder,"*.lnk").Length==1,"start menu shortcut");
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
