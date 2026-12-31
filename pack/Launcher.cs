using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net.Sockets;
using System.Reflection;
using System.Windows.Forms;

internal static class Launcher
{
    private const string ResourceName = "SnowLeague.GameHtml";
#if PUBLIC_BUILD
    private const string GameFolder = "SnowLeaguePublic";
#else
    private const string GameFolder = "SnowLeague";
#endif

    [STAThread]
    private static int Main(string[] args)
    {
        if (args.Length == 1 && args[0] == "--room-test")
        {
            try
            {
                using (RoomServer test = new RoomServer(true))
                {
                    // Private handshake for a test runner with redirected stdout.
                    if (!Console.IsOutputRedirected) return 1;
                    Console.WriteLine(test.Fragment);
                    Console.Out.Flush();
                    test.WaitForHost();
                }
                return 0;
            }
            catch { return 1; }
        }
        if (args.Length != 0)
        {
            if (args.Length != 1 || !String.Equals(args[0], "--verify", StringComparison.OrdinalIgnoreCase))
                return 1;
            try
            {
                string adjacent = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Снежная лига.html");
                return Matches(adjacent) ? 0 : 1;
            }
            catch { return 1; }
        }

        try
        {
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            if (String.IsNullOrEmpty(local))
                throw new IOException("Не найдена папка локальных данных пользователя.");
            string folder = Path.Combine(local, GameFolder);
            Directory.CreateDirectory(folder);
            string game = Path.Combine(folder, "game.html");
            if (!File.Exists(game) || !Matches(game))
            {
                using (Stream resource = ReadGame())
                using (FileStream file = new FileStream(game, FileMode.Create, FileAccess.Write, FileShare.None))
                    resource.CopyTo(file);
            }
            RoomServer server;
            try { server = new RoomServer(false); }
            catch (SocketException)
            {
                // The offline tournament still works if loopback is unavailable.
                OpenGame(game, "");
                return 0;
            }
            using (server)
            {
                if (OpenGame(game, server.Fragment)) server.WaitForHost();
            }
            return 0;
        }
        catch (Exception error)
        {
            MessageBox.Show("Не удалось открыть игру.\r\n\r\n" + error.Message,
                "Снежная лига", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    private static Stream ReadGame()
    {
        Assembly app = Assembly.GetExecutingAssembly();
        Stream data = app.GetManifestResourceStream(ResourceName + ".gz");
        if (data != null)
        {
            foreach (char c in "SNOWLEAGUE-HTML-GZIP-1\n")
            {
                if (data.ReadByte() == c) continue;
                data.Dispose();
                throw new InvalidDataException("Повреждены данные игры.");
            }
            return new GZipStream(data, CompressionMode.Decompress);
        }
        data = app.GetManifestResourceStream(ResourceName);
        if (data == null)
            throw new InvalidDataException("В приложении нет файла игры.");
        return data;
    }

    private static bool Matches(string path)
    {
        using (Stream embedded = ReadGame())
        using (FileStream disk = File.OpenRead(path))
        {
            if (embedded.CanSeek && embedded.Length != disk.Length) return false;
            byte[] expected = new byte[65536];
            byte[] actual = new byte[expected.Length];
            int count;
            while ((count = embedded.Read(expected, 0, expected.Length)) > 0)
            {
                int have = 0;
                while (have < count)
                {
                    int n = disk.Read(actual, have, count - have);
                    if (n == 0) return false;
                    have += n;
                }
                for (int i = 0; i < count; i++)
                    if (actual[i] != expected[i]) return false;
            }
            return disk.Position == disk.Length;
        }
    }

    private static bool OpenGame(string game, string fragment)
    {
        string url = new Uri(game).AbsoluteUri + fragment;
        foreach (Environment.SpecialFolder root in new[] {
            Environment.SpecialFolder.ProgramFilesX86,
            Environment.SpecialFolder.ProgramFiles,
            Environment.SpecialFolder.LocalApplicationData
        })
        {
            string directory = Environment.GetFolderPath(root);
            if (String.IsNullOrEmpty(directory)) continue;
            string edge = Path.Combine(directory, @"Microsoft\Edge\Application\msedge.exe");
            if (!File.Exists(edge)) continue;
            try
            {
                Process.Start(new ProcessStartInfo(edge, "--app=\"" + url + "\"")
                    { UseShellExecute = false });
                return true;
            }
            catch (System.ComponentModel.Win32Exception) { }
        }
        if (fragment.Length != 0)
        {
            try
            {
                Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
                return true;
            }
            catch (System.ComponentModel.Win32Exception) { }
        }
        Process.Start(new ProcessStartInfo(game) { UseShellExecute = true });
        return false;
    }
}
