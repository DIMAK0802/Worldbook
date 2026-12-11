using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using System.Text;
using System.Security.Principal;

static class Launcher {
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr window);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr window,int command);
    delegate bool EnumWindowCallback(IntPtr window,IntPtr argument);
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumWindowCallback callback,IntPtr argument);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window,out uint processId);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr window,StringBuilder text,int length);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr window,uint message,IntPtr wParam,IntPtr lParam);
    [DllImport("advapi32.dll",SetLastError=true)] static extern bool OpenProcessToken(IntPtr process,uint access,out IntPtr token);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);

    static bool SameUser(Process process){
        IntPtr token=IntPtr.Zero;
        try{
            if(!OpenProcessToken(process.Handle,8,out token))return false;
            using(var owner=new WindowsIdentity(token))
            using(var current=WindowsIdentity.GetCurrent())
                return owner.User.Equals(current.User);
        }catch{return false;}
        finally{if(token!=IntPtr.Zero)CloseHandle(token);}
    }

    static IntPtr FindWindow(int processId){
        IntPtr result=IntPtr.Zero;
        EnumWindows(delegate(IntPtr window,IntPtr argument){
            uint owner;GetWindowThreadProcessId(window,out owner);
            if(owner!=processId||!IsWindowVisible(window))return true;
            var title=new StringBuilder(512);GetWindowText(window,title,title.Capacity);
            if(!title.ToString().Contains("Worldbook"))return true;
            result=window;return false;
        },IntPtr.Zero);
        return result;
    }

    [STAThread]
    static int Main(string[] args){
        try{
            string root=AppDomain.CurrentDomain.BaseDirectory;
            string versions=Path.Combine(root,"Versions");
            string name=File.ReadAllText(Path.Combine(versions,"current.txt")).Trim();
            if(Path.GetFileName(name)!=name||!name.StartsWith("Worldbook-",StringComparison.Ordinal)||!name.EndsWith(".exe",StringComparison.OrdinalIgnoreCase))
                throw new InvalidDataException("Некорректный указатель версии.");
            string executable=Path.Combine(versions,name);
            if(args.Length==1&&args[0]=="--verify-update"){
                using(var check=Process.Start(executable,"--verify-update")){check.WaitForExit();return check.ExitCode;}
            }
            foreach(var process in Process.GetProcesses()){
                using(process){
                    if(process.Id==Process.GetCurrentProcess().Id||!process.ProcessName.StartsWith("Worldbook",StringComparison.OrdinalIgnoreCase))continue;
                    string path;
                    try{path=process.MainModule.FileName;}catch{continue;}
                    if(!path.StartsWith(root,StringComparison.OrdinalIgnoreCase))continue;
                    bool runningVersion=path.StartsWith(versions+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase);
                    bool legacy=String.Equals(path,Path.Combine(root,"Worldbook.exe"),StringComparison.OrdinalIgnoreCase);
                    if(!runningVersion&&!legacy)continue;
                    if(!SameUser(process))continue;
                    IntPtr window=FindWindow(process.Id);
                    // A process on a different desktop cannot be activated here.
                    if(window==IntPtr.Zero)continue;
                    if(window!=IntPtr.Zero){
                        ShowWindow(window,9);SetForegroundWindow(window);
                    }
                    if(String.Equals(path,executable,StringComparison.OrdinalIgnoreCase))return 0;
                    // A launch request with a newer version ready is a restart.
                    // WM_CLOSE lets the editor save or ask about pending changes.
                    if(window!=IntPtr.Zero){
                        PostMessage(window,0x0010,IntPtr.Zero,IntPtr.Zero);
                        if(process.WaitForExit(8000))continue;
                    }
                    MessageBox.Show("Завершите работу в открытом Worldbook, сохраните изменения и запустите программу снова.","Обновление Worldbook");
                    return 0;
                }
            }
            // Once the legacy process has exited, its familiar entry point can
            // also become a launcher. Failure leaves the new entry point usable.
            string oldEntry=Path.Combine(root,"Worldbook.exe");
            string ownEntry=Application.ExecutablePath;
            if(!String.Equals(ownEntry,oldEntry,StringComparison.OrdinalIgnoreCase)){
                try{File.Copy(ownEntry,oldEntry,true);}catch(IOException){}catch(UnauthorizedAccessException){}
            }
            Process.Start(new ProcessStartInfo(executable){WorkingDirectory=root});
            return 0;
        }catch(Exception ex){MessageBox.Show(ex.Message,"Worldbook");return 1;}
    }
}
