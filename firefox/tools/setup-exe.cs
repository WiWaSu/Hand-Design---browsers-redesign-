using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Windows.Forms;

[assembly: AssemblyTitle("Hand Design Setup")]
[assembly: AssemblyProduct("Hand Design")]
[assembly: AssemblyCompany("Hand Design")]
[assembly: AssemblyDescription("Hand Design Setup")]
[assembly: AssemblyVersion(Setup.Version)]
[assembly: AssemblyFileVersion(Setup.Version)]
[assembly: AssemblyInformationalVersion(Setup.Version)]

static partial class Setup
{
    [DllImport("wtsapi32.dll", CharSet = CharSet.Unicode)]
    static extern bool WTSQuerySessionInformation(IntPtr server, int session, int infoClass, out IntPtr buffer, out int bytes);
    [DllImport("wtsapi32.dll")]
    static extern void WTSFreeMemory(IntPtr memory);

    // кто вошёл в Windows в этом сеансе (WTSUserName = 5, WTSDomainName = 7)
    static string SessionInfo(int infoClass)
    {
        IntPtr buffer;
        int bytes;
        if (!WTSQuerySessionInformation(IntPtr.Zero, -1, infoClass, out buffer, out bytes)) return "";
        try { return Marshal.PtrToStringUni(buffer) ?? ""; }
        finally { WTSFreeMemory(buffer); }
    }

    [STAThread]
    static void Main()
    {
        try
        {
            // права ввёл другой пользователь: установщик работал бы с его профилями браузера, а не с вашими
            string sessionUser = SessionInfo(7) + "\\" + SessionInfo(5);
            string current = WindowsIdentity.GetCurrent().Name;
            if (SessionInfo(5) != "" && !string.Equals(sessionUser, current, StringComparison.OrdinalIgnoreCase))
            {
                MessageBox.Show(
                    "Права администратора дали от имени другой учётной записи (" + current + "), а в Windows сейчас вошли вы (" + sessionUser + ").\n\n" +
                    "Hand Design ставится в браузер того, от чьего имени запущен установщик, поэтому сейчас он попал бы не к вам. " +
                    "Войдите в Windows под учётной записью с правами администратора или попросите администратора дать их вашей учётной записи.",
                    "Hand Design", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }

            // exe запускается с правами администратора (манифест) и распаковывает установщик в Program Files:
            // туда без прав администратора не пишут, поэтому файлы нельзя подменить до запуска
            string dest = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Hand Design", "Setup");
            try { if (Directory.Exists(dest)) Directory.Delete(dest, true); }
            catch (IOException) { dest += "-" + DateTime.Now.Ticks; }
            catch (UnauthorizedAccessException) { dest += "-" + DateTime.Now.Ticks; }
            Directory.CreateDirectory(dest);
            using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))
            using (ZipArchive zip = new ZipArchive(s))
                zip.ExtractToDirectory(dest);

            string script = Path.Combine(dest, "files", "installer.ps1");
            string appData = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
            // полный путь: по короткому имени Windows сначала ищет программу в папке установщика (обычно «Загрузки»)
            string ps = Path.Combine(Environment.SystemDirectory, "WindowsPowerShell", "v1.0", "powershell.exe");
            ProcessStartInfo psi = new ProcessStartInfo(ps,
                "-NoProfile -ExecutionPolicy Bypass -STA -WindowStyle Hidden -File \"" + script + "\" -Gui -UserAppData \"" + appData + "\"");
            psi.UseShellExecute = false;
            psi.CreateNoWindow = true;
            psi.WorkingDirectory = dest;
            Process.Start(psi);
        }
        catch (Exception e)
        {
            MessageBox.Show("Не получилось запустить установщик Hand Design.\n\n" + e.Message, "Hand Design", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}
