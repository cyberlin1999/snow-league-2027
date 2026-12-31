using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Management;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;

// Bound to one open room. Route lookups read Windows' table without contacting phones.
// Only an explicit, authenticated host action can request an elevated repair.
internal sealed class LanRoutes
{
    [StructLayout(LayoutKind.Sequential, Size = 56)]
    private struct ForwardRow // MIB_IPFORWARDROW, first six DWORDs
    {
        public uint Destination, Mask, Policy, NextHop, InterfaceIndex, Type;
    }

    [DllImport("iphlpapi.dll")]
    private static extern uint GetBestRoute(uint destination, uint source, out ForwardRow route);

    internal sealed class Plan
    {
        public IPAddress Address;
        public int Index, Length;
        public string Prefix, First, Second;
        public IPAddress[] Samples;

        public bool Same(Plan other)
        {
            return other != null && Index == other.Index && Address.Equals(other.Address) && Prefix == other.Prefix;
        }
    }

    private static uint Number(IPAddress ip)
    {
        return (uint)IPAddress.NetworkToHostOrder(BitConverter.ToInt32(ip.GetAddressBytes(), 0));
    }

    private static IPAddress Address(uint n)
    {
        return new IPAddress(BitConverter.GetBytes(IPAddress.HostToNetworkOrder((int)n)));
    }

    internal static Plan Calculate(IPAddress local, IPAddress mask, IPAddress gateway, int index)
    {
        if (index <= 0 || !RoomServer.IsPrivate(local) || !RoomServer.IsPrivate(gateway) ||
            mask == null || mask.AddressFamily != AddressFamily.InterNetwork) return null;
        uint m = Number(mask), ip = Number(local), gw = Number(gateway), network = ip & m;
        // Never offer broad corporate ranges or point-to-point links.
        int bits = 20;
        while (bits <= 29 && (UInt32.MaxValue << (32 - bits)) != m) bits++;
        if (bits > 29 || (gw & m) != network || gw == ip || ip == network || gw == network ||
            ip == (network | ~m) || gw == (network | ~m)) return null;
        uint half = 1u << (31 - bits);
        var samples = new[] { network, network + half }.SelectMany(start =>
            new[] { start + half/2, start + 1, start + half - 2, start + half - 1, start }.Distinct()
                .Where(n => n != ip && n != gw && n != network && n != (network | ~m)).Take(2)).Select(Address).ToArray();
        return new Plan {
            Address = local, Index = index, Length = bits, Prefix = Address(network) + "/" + bits,
            First = Address(network) + "/" + (bits+1), Second = Address(network+half) + "/" + (bits+1),
            Samples = samples
        };
    }

    private static Plan Locate(IPAddress ip)
    {
        foreach (var adapter in NetworkInterface.GetAllNetworkInterfaces())
        {
            if (adapter.OperationalStatus != OperationalStatus.Up) continue;
            var kind = adapter.NetworkInterfaceType;
            if (kind != NetworkInterfaceType.Ethernet && kind != NetworkInterfaceType.GigabitEthernet &&
                kind != NetworkInterfaceType.Wireless80211) continue;
            var props = adapter.GetIPProperties();
            var local = props.UnicastAddresses.FirstOrDefault(u => u.Address.Equals(ip));
            if (local == null) continue;
            foreach (var g in props.GatewayAddresses)
            {
                var plan = Calculate(ip, local.IPv4Mask, g.Address, props.GetIPv4Properties().Index);
                if (plan != null) return plan;
            }
        }
        return null;
    }

    private static bool Trusted(int index)
    {
        using (var search = new ManagementObjectSearcher(@"root\StandardCimv2",
            "SELECT NetworkCategory FROM MSFT_NetConnectionProfile WHERE InterfaceIndex = " + index))
        using (var rows = search.Get())
        {
            return rows.Count == 1 && rows.Cast<ManagementObject>().All(r => Convert.ToInt32(r["NetworkCategory"]) == 1);
        }
    }

    internal static string Inspect(Plan plan)
    {
        if (plan == null) return "unsupported";
        bool conflict = false;
        uint source = BitConverter.ToUInt32(plan.Address.GetAddressBytes(), 0);
        foreach (var ip in plan.Samples)
        {
            ForwardRow row;
            if (GetBestRoute(BitConverter.ToUInt32(ip.GetAddressBytes(), 0), source, out row) != 0)
                return "unknown";
            if (row.InterfaceIndex != plan.Index || row.Type != 3 || row.NextHop != 0) conflict = true;
        }
        if (!Trusted(plan.Index)) return "restricted";
        return conflict ? "conflict" : "direct";
    }

    private readonly IPAddress local;
    private readonly object gate = new object();
    private Plan plan;
    private string state = "checking";
    private bool busy, closed;

    public LanRoutes(IPAddress localAddress)
    {
        local = localAddress;
        Refresh();
    }

    public void Close() { lock (gate) closed = true; }
    public object Report()
    {
        lock (gate) return new { state = state, prefix = plan == null ? "" : plan.Prefix };
    }

    public void Refresh()
    {
        lock (gate)
        {
            if (closed || busy) return;
            busy = true;
            ThreadPool.QueueUserWorkItem(_ => Check(null, false));
        }
    }

    public bool Request(string prefix, bool persist)
    {
        lock (gate)
        {
            if (closed || busy || plan == null || prefix != plan.Prefix ||
                (state != "conflict" && state != "failed" && state != "cancelled")) return false;
            busy = true;
            state = "working";
            var expected = plan;
            ThreadPool.QueueUserWorkItem(_ => Check(expected, persist));
            return true;
        }
    }

    private void Check(Plan expected, bool persist)
    {
        Plan found = null;
        string result = "unknown";
        try
        {
            found = Locate(local);
            result = Inspect(found);
            if (expected != null && expected.Same(found) && result == "conflict")
            {
                lock (gate) if (closed) return;
                bool applied = Apply(found, persist);
                found = Locate(local);
                result = Inspect(found);
                if (result == "conflict" || !applied && result != "direct") result = "failed";
            }
        }
        catch (System.ComponentModel.Win32Exception e)
        {
            result = expected == null ? "unknown" : e.NativeErrorCode == 1223 ? "cancelled" : "failed";
        }
        catch (Exception) { result = expected == null ? "unknown" : "failed"; }
        finally
        {
            lock (gate)
            {
                if (expected == null && result == "conflict" && found.Same(plan) &&
                    (state == "failed" || state == "cancelled")) result = state;
                plan = found;
                state = result;
                busy = false;
            }
        }
    }

    private static ProcessStartInfo BuildCommand(Plan p, bool persist)
    {
        // No filenames, adapter names, IP strings or script text supplied by the UI.
        string script;
        using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("SnowLeague.LanRoutes"))
        using (var reader = new StreamReader(stream)) script = reader.ReadToEnd();
        string args = String.Format(CultureInfo.InvariantCulture,
            "-NoProfile -NonInteractive -Command $idx={0}; $ip='{1}'; $bits={2}; $parts=@('{3}','{4}'); $persist={5}; $samples=@('{6}'); ",
            p.Index, p.Address, p.Length, p.First, p.Second, persist ? "$true" : "$false",
            String.Join("','", p.Samples.Select(ip => ip.ToString())));
        string system = Environment.GetFolderPath(Environment.SpecialFolder.System);
        return new ProcessStartInfo(Path.Combine(system, @"WindowsPowerShell\v1.0\powershell.exe"), args + script)
        {
            UseShellExecute = true, Verb = "runas", WorkingDirectory = system, WindowStyle = ProcessWindowStyle.Hidden
        };
    }

    private static bool Apply(Plan p, bool persist)
    {
        using (var child = Process.Start(BuildCommand(p, persist)))
        {
            return child != null && child.WaitForExit(90000) && child.ExitCode == 0;
        }
    }
}
