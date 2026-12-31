using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using Json = System.Collections.Generic.Dictionary<string, object>;

// One process per TV window. Only the TV can create a room or advance its poll.
// All state is in memory. Requests are read and replies sent outside the lock.
internal sealed class RoomServer : IDisposable
{
    private sealed class Team
    {
        public int Id;
        public string Name, Token;
        public long LastSeen;
    }

    private sealed class Poll
    {
        public string Round = "", Phase = "idle", Question = "", Yes = "", No = "", Reason = "";
        public int Active = -1;
        public long Deadline;
        public int[] Eligible = new int[0];
        public Dictionary<int, bool> Votes = new Dictionary<int, bool>();
        public bool Answer, DrawingRound;
        public int[] Winners()
        {
            return Eligible.Where(id => Votes.ContainsKey(id) && Votes[id] == Answer).ToArray();
        }
    }

    private readonly object gate = new object();
    private readonly Stopwatch clock = Stopwatch.StartNew();
    private readonly bool test;
    private readonly byte[] mobile;
    private readonly Port host;
    private Port phones;
    private LanRoutes lan;
    private string room;
    private string phoneMode = "all";
    private long heartbeat, refresh;
    private string[] addresses = new string[0];
    private Dictionary<string,string> adapterNames = new Dictionary<string,string>();
    private long unjoinedUntil;
    private Team[] teams = new Team[0];
    private Poll poll = new Poll();
    private int drawingVersion;
    private string drawingToken, drawingWord;
    private long drawingExpiry;

    public string Fragment { get; private set; }

    public RoomServer(bool testOnly)
    {
        test = testOnly;
        using (Stream page = Assembly.GetExecutingAssembly().GetManifestResourceStream("SnowLeague.Mobile"))
        using (MemoryStream copy = new MemoryStream())
        {
            if (page == null) throw new InvalidDataException("Нет страницы для телефона.");
            page.CopyTo(copy);
            mobile = copy.ToArray();
        }
        string secret = NewKey();
        host = new Port(this, IPAddress.Loopback, secret);
        Fragment = "#league=" + host.Endpoint.Port + "." + secret;
    }

    public void WaitForHost()
    {
        while (true)
        {
            Thread.Sleep(1000);
            lock (gate)
            {
                TimeLeft();
                if (clock.ElapsedMilliseconds - heartbeat >= 90000) return;
            }
        }
    }

    public void Dispose()
    {
        lock (gate)
        {
            host.Stop();
            CloseRoom();
        }
    }

    private static string NewKey()
    {
        byte[] bytes = new byte[16];
        using (RandomNumberGenerator generator = RandomNumberGenerator.Create()) generator.GetBytes(bytes);
        return BitConverter.ToString(bytes).Replace("-", "").ToLowerInvariant();
    }

    internal static bool IsPrivate(IPAddress address)
    {
        if (address.AddressFamily != AddressFamily.InterNetwork) return false;
        byte[] b = address.GetAddressBytes();
        return b[0] == 10 || (b[0] == 172 && b[1] >= 16 && b[1] <= 31)
            || (b[0] == 192 && b[1] == 168);
    }

    private void RefreshAddresses()
    {
        refresh = clock.ElapsedMilliseconds + 10000;
        adapterNames = new Dictionary<string,string>();
        if (test) { addresses = new[] { "127.0.0.1" }; adapterNames.Add(addresses[0], "Loopback"); return; }
        try
        {
            // A VPN or Hyper-V switch also has a private address. Prefer LAN adapters
            // with an IPv4 gateway, but keep direct links and hotspots selectable.
            var candidates = new List<Tuple<int,string,string>>();
            foreach (NetworkInterface net in NetworkInterface.GetAllNetworkInterfaces())
            {
                if (net.OperationalStatus != OperationalStatus.Up) continue;
                try
                {
                    var props = net.GetIPProperties();
                    bool wifi = net.NetworkInterfaceType == NetworkInterfaceType.Wireless80211;
                    bool lan = wifi || net.NetworkInterfaceType == NetworkInterfaceType.Ethernet ||
                        net.NetworkInterfaceType == NetworkInterfaceType.GigabitEthernet;
                    bool gateway = props.GatewayAddresses.Any(g => g.Address.AddressFamily == AddressFamily.InterNetwork &&
                        !g.Address.Equals(IPAddress.Any));
                    int priority = (lan ? 4 : 0) + (gateway ? 2 : 0) + (wifi ? 1 : 0);
                    foreach (var ip in props.UnicastAddresses)
                        if (IsPrivate(ip.Address)) candidates.Add(Tuple.Create(priority, ip.Address.ToString(), net.Name));
                }
                catch (NetworkInformationException) { continue; }
            }
            var ordered = candidates.OrderByDescending(c => c.Item1).GroupBy(c => c.Item2).Select(g => g.First()).ToArray();
            addresses = ordered.Select(c => c.Item2).ToArray();
            foreach (var c in ordered) adapterNames[c.Item2] = c.Item3;
        }
        catch (NetworkInformationException) { addresses = new string[0]; }
    }

    private void CloseRoom()
    {
        if (lan != null) lan.Close();
        lan = null;
        if (phones != null) phones.Stop();
        phones = null;
        unjoinedUntil = 0;
        room = null;
        teams = new Team[0];
        poll = new Poll();
        ForgetDrawing();
    }

    private void ForgetDrawing()
    {
        drawingToken = drawingWord = null;
        drawingExpiry = 0;
    }

    // Called under gate, including at the point where a ballot is accepted.
    // A throttled or disconnected TV cannot extend the voting window.
    private long TimeLeft()
    {
        if (poll.Phase != "poll") return 0;
        long left = poll.Deadline - clock.ElapsedMilliseconds;
        if (left > 0) return left;
        poll.Phase = "lock";
        return 0;
    }

    private object Error(string code)
    {
        return new { ok = false, error = code, leftMs = code == "room" ? 0 : TimeLeft() };
    }
    private static object Field(Json data, string key)
    {
        object value;
        return data.TryGetValue(key, out value) ? value : null;
    }

    private static string Text(Json data, string key, int limit)
    {
        string value = Field(data, key) as string;
        if (String.IsNullOrWhiteSpace(value) || value.Length > limit) throw new InvalidDataException();
        return value;
    }

    private static int TeamId(object value)
    {
        if (!(value is int) || (int)value < 0 || (int)value > 10) throw new InvalidDataException();
        return (int)value;
    }

    private static object[] List(Json data, string key)
    {
        object[] value = Field(data, key) as object[];
        if (value == null || value.Length > 11) throw new InvalidDataException();
        return value;
    }

    private static Team[] ReadTeams(Json data)
    {
        List<Team> roster = new List<Team>();
        foreach (object item in List(data, "teams"))
        {
            Json row = item as Json;
            if (row == null) throw new InvalidDataException();
            int id = TeamId(Field(row, "id"));
            if (roster.Any(t => t.Id == id)) throw new InvalidDataException();
            roster.Add(new Team { Id = id, Name = Text(row, "name", 100) });
        }
        if (roster.Count == 0) throw new InvalidDataException();
        return roster.ToArray();
    }

    private object Handle(Port source, Json data)
    {
        lock (gate)
        {
            try
            {
                string op = Text(data, "op", 12);
                TimeLeft();
                if (drawingToken != null && clock.ElapsedMilliseconds >= drawingExpiry) ForgetDrawing();
                if (source == host)
                {
                    heartbeat = clock.ElapsedMilliseconds;
                    if (op != "lanFix" && (heartbeat >= refresh || op == "open"))
                    {
                        RefreshAddresses();
                        if (lan != null) lan.Refresh();
                    }
                    return Host(data, op);
                }
                if (source != phones || room != Field(data, "room") as string) return Error("room");
                return Phone(data, op);
            }
            catch (InvalidDataException) { return Error("invalid"); }
        }
    }

    private object Host(Json data, string op)
    {
        if (op == "close") CloseRoom();
        else if (op == "open")
        {
            Team[] roster = ReadTeams(data);
            string address = Text(data, "address", 15);
            if (!addresses.Contains(address)) return Error("address");
            if (phones == null || phones.Endpoint.Address.ToString() != address ||
                roster.Length != teams.Length || roster.Any(r => !teams.Any(t => t.Id == r.Id && t.Name == r.Name)))
            {
                Port next;
                string key = NewKey();
                try { next = new Port(this, IPAddress.Parse(address), null); }
                catch (SocketException) { return Error("address"); }
                CloseRoom();
                phones = next;
                if (!test) lan = new LanRoutes(phones.Endpoint.Address);
                teams = roster;
                room = key;
            }
            string mode = Field(data, "mode") as string;
            phoneMode = mode == "drawing" || mode == "votes" ? mode : "all";
            ForgetDrawing();
        }
        else if (op != "status")
        {
            if (phones == null) return Error("closed");
            if (op == "lanFix")
            {
                if (test || lan == null || room != Field(data, "room") as string ||
                    !(Field(data, "persist") is bool) || !lan.Request(Field(data, "prefix") as string, (bool)data["persist"]))
                    return Error("unavailable");
            }
            else if (op == "reset")
            {
                teams = ReadTeams(data);
                poll = new Poll();
                ForgetDrawing();
            }
            else if (op == "release")
            {
                int id = TeamId(Field(data, "id"));
                Team team = teams.FirstOrDefault(t => t.Id == id);
                if (team == null) return Error("invalid");
                if (team.Token == drawingToken) ForgetDrawing();
                team.Token = null;
            }
            else if (op == "idle")
            {
                ForgetDrawing();
                poll = new Poll();
            }
            else if (op == "drawing" || op == "clearDrawing")
            {
                // A late packet from an earlier card must never replace a newer
                // card or clear it. A release revokes access even after rejoin.
                if (room != Field(data, "room") as string || !(Field(data, "version") is int) ||
                    (int)data["version"] <= drawingVersion) return Error("closed");
                drawingVersion = (int)data["version"];
                ForgetDrawing();
                if (op == "drawing")
                {
                    int id = TeamId(Field(data, "id"));
                    // A sealed artist ballot can coexist with the private hint.
                    // Practice has one simulated audience handset (id 10).
                    bool artist = poll.DrawingRound && poll.Phase == "lock" &&
                        (id == poll.Active || (id == 10 && teams.Count() == 1)) &&
                        poll.Round == (Field(data, "round") as string);
                    if (poll.Phase != "idle" && !artist) return Error("closed");
                    Team target = teams.FirstOrDefault(t => t.Id == id);
                    if (target == null || target.Token == null || heartbeat - target.LastSeen >= 3500)
                        return Error("offline");
                    drawingWord = Text(data, "word", 150);
                    drawingToken = target.Token;
                    drawingExpiry = clock.ElapsedMilliseconds + 300000;
                }
            }
            else if (op == "poll")
            {
                object length = data.ContainsKey("seconds") ? data["seconds"] : 20;
                if (!(length is int) || !new[] { 15, 20, 30, 45 }.Contains((int)length)) return Error("invalid");
                Poll next = new Poll {
                    Round = Text(data, "round", 180), Active = TeamId(Field(data, "active")),
                    Question = Text(data, "question", 1024), Yes = Text(data, "yes", 180),
                    No = Text(data, "no", 180), Eligible = List(data, "eligible").Select(TeamId).OrderBy(i => i).ToArray(),
                    Phase = "poll", DrawingRound = true.Equals(Field(data, "drawingRound"))
                };
                if (next.Eligible.Distinct().Count() != next.Eligible.Length ||
                    next.Eligible.Any(id => id == next.Active || !teams.Any(t => t.Id == id))) return Error("invalid");
                if (next.Round == poll.Round)
                {
                    if (next.Active != poll.Active || !next.Eligible.SequenceEqual(poll.Eligible)) return Error("invalid");
                }
                else
                {
                    ForgetDrawing();
                    next.Deadline = clock.ElapsedMilliseconds + (int)length * 1000;
                    poll = next;
                }
            }
            else if (op == "lock" || op == "result")
            {
                if (poll.Round != Text(data, "round", 180)) return Error("closed");
                if (op == "lock")
                {
                    if (poll.Phase == "poll") poll.Phase = "lock";
                }
                else
                {
                    if (poll.Phase == "poll") return Error("closed");
                    if (!(Field(data, "answer") is bool)) return Error("invalid");
                    poll.Reason = Text(data, "reason", 1024);
                    poll.Answer = (bool)data["answer"];
                    ForgetDrawing();
                    poll.Phase = "result";
                }
            }
            else return Error("invalid");
        }

        Json response = new Json {
            { "ok", true }, { "addresses", addresses }, { "adapters", adapterNames },
            { "lan", lan == null ? null : lan.Report() },
            { "choosing", phones != null && clock.ElapsedMilliseconds < unjoinedUntil },
            { "drawingVersion", drawingVersion },
            { "url", phones == null ? "" : "http://" + phones.Endpoint + "/#" + room },
            { "teams", teams.Select(t => new { id = t.Id, name = t.Name }).ToArray() },
            { "claimed", teams.Where(t => t.Token != null).Select(t => t.Id).ToArray() },
            { "online", teams.Where(t => t.Token != null && heartbeat - t.LastSeen < 15000).Select(t => t.Id).ToArray() },
            { "count", poll.Eligible.Length }, { "voted", poll.Votes.Count },
            { "leftMs", TimeLeft() }, { "phase", poll.Phase }, { "round", poll.Round }
        };
        if (op == "result")
        {
            response["winners"] = poll.Winners();
            response["yesCount"] = poll.Votes.Values.Count(v => v);
        }
        return response;
    }

    // One HTTP/1.x request per connection. Only the authenticated file-origin
    // endpoint supports CORS. Phones fetch their own page and use the same origin.
    private sealed class Port
    {
        private readonly RoomServer server;
        private readonly TcpListener listener;
        private readonly string secret;
        private int pending;
        private volatile bool stopped;
        public readonly IPEndPoint Endpoint;

        public Port(RoomServer owner, IPAddress address, string hostSecret)
        {
            server = owner;
            secret = hostSecret;
            listener = new TcpListener(address, 0);
            listener.ExclusiveAddressUse = true;
            listener.Start(32);
            Endpoint = (IPEndPoint)listener.LocalEndpoint;
            new Thread(Accept) { IsBackground = true }.Start();
        }

        public void Stop()
        {
            stopped = true;
            listener.Stop();
        }

        private void Accept()
        {
            while (!stopped)
            {
                TcpClient client;
                try { client = listener.AcceptTcpClient(); }
                catch (InvalidOperationException) { return; }
                catch (SocketException) { continue; }
                if (Interlocked.Increment(ref pending) > 32)
                {
                    Interlocked.Decrement(ref pending);
                    client.Close();
                }
                else ThreadPool.QueueUserWorkItem(Serve, client);
            }
        }

        private void Serve(object state)
        {
            try
            {
                using (TcpClient client = (TcpClient)state)
                {
                    IPAddress remote = ((IPEndPoint)client.Client.RemoteEndPoint).Address;
                    if (Endpoint.Address.Equals(IPAddress.Loopback) ? !IPAddress.IsLoopback(remote) : !IsPrivate(remote)) return;
                    client.ReceiveTimeout = client.SendTimeout = 4000;
                    using (NetworkStream socket = client.GetStream())
                    {
                        try { Respond(socket); }
                        catch (InvalidDataException) { Reject(socket, "400 Bad Request"); }
                        catch (ArgumentException) { Reject(socket, "400 Bad Request"); }
                        catch (InvalidOperationException) { Reject(socket, "400 Bad Request"); }
                    }
                }
            }
            catch (IOException) { }
            catch (SocketException) { }
            catch (ObjectDisposedException) { }
            finally { Interlocked.Decrement(ref pending); }
        }

        private const int BodyLimit = 16384;
        private static readonly UTF8Encoding Utf8 = new UTF8Encoding(false, true);

        private static string[] ReadHeaders(Stream input, Stopwatch timer)
        {
            byte[] bytes = new byte[8192];
            for (int i = 0; i < bytes.Length && timer.ElapsedMilliseconds < 4000; i++)
            {
                int b = input.ReadByte();
                if (b < 0) throw new EndOfStreamException();
                bytes[i] = (byte)b;
                if (i >= 3 && bytes[i - 3] == 13 && bytes[i - 2] == 10 && bytes[i - 1] == 13 && b == 10)
                    return Encoding.ASCII.GetString(bytes, 0, i - 3).Split(new[] { "\r\n" }, StringSplitOptions.None);
            }
            throw new InvalidDataException();
        }

        private void Respond(NetworkStream socket)
        {
            Stopwatch timer = Stopwatch.StartNew();
            BufferedStream input = new BufferedStream(socket);
            string[] lines = ReadHeaders(input, timer);
            string[] request = lines[0].Split(' ');
            if (request.Length != 3 || (request[2] != "HTTP/1.1" && request[2] != "HTTP/1.0"))
                throw new InvalidDataException();
            Dictionary<string, string> headers = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            for (int i = 1; i < lines.Length; i++)
            {
                int split = lines[i].IndexOf(':');
                if (split < 1) throw new InvalidDataException();
                headers.Add(lines[i].Substring(0, split), lines[i].Substring(split + 1).Trim());
            }
            string host, origin;
            bool local = secret != null;
            if (!headers.TryGetValue("Host", out host) || host != Endpoint.ToString() ||
                (headers.TryGetValue("Origin", out origin) && origin != (local ? "null" : "http://" + host)))
            {
                Reject(socket, "403 Forbidden");
                return;
            }
            if (!local && request[0] == "GET" && request[1] == "/")
            {
                Send(socket, "200 OK", "text/html", server.mobile);
                return;
            }
            if (request[1] != (local ? "/host" : "/phone")) { Reject(socket, "404 Not Found"); return; }
            if (local && request[0] == "OPTIONS")
            {
                Send(socket, "204 No Content", "application/json", new byte[0]);
                return;
            }
            if (request[0] != "POST") { Reject(socket, "405 Method Not Allowed"); return; }
            string auth;
            if (local && (!headers.TryGetValue("Authorization", out auth) || auth != "Bearer " + secret))
            {
                Reject(socket, "403 Forbidden");
                return;
            }
            string type, length;
            int size;
            if (!headers.TryGetValue("Content-Type", out type) ||
                !String.Equals(type.Split(';')[0].Trim(), "application/json", StringComparison.OrdinalIgnoreCase) ||
                headers.ContainsKey("Transfer-Encoding") || !headers.TryGetValue("Content-Length", out length) ||
                !Int32.TryParse(length, NumberStyles.None, CultureInfo.InvariantCulture, out size) ||
                size < 2 || size > BodyLimit) throw new InvalidDataException();

            byte[] body = new byte[size];
            int used = 0;
            while (used < size)
            {
                if (timer.ElapsedMilliseconds >= 4000) throw new InvalidDataException();
                int count = input.Read(body, used, size - used);
                if (count == 0) throw new EndOfStreamException();
                used += count;
            }
            if (stopped) return;
            JavaScriptSerializer json = new JavaScriptSerializer { RecursionLimit = 8, MaxJsonLength = BodyLimit };
            Json data = json.DeserializeObject(Utf8.GetString(body)) as Json;
            if (data == null) throw new InvalidDataException();
            object result = server.Handle(this, data);
            Send(socket, "200 OK", "application/json", Utf8.GetBytes(json.Serialize(result)));
        }

        private void Reject(Stream socket, string status)
        {
            Send(socket, status, "application/json", Utf8.GetBytes("{\"ok\":false,\"error\":\"invalid\",\"leftMs\":0}"));
        }

        private void Send(Stream socket, string status, string type, byte[] body)
        {
            string head = "HTTP/1.1 " + status + "\r\nConnection: close\r\nCache-Control: no-store\r\n" +
                "Content-Type: " + type + "; charset=utf-8\r\nContent-Length: " + body.Length + "\r\n" +
                "Referrer-Policy: no-referrer\r\nX-Content-Type-Options: nosniff\r\n" +
                (secret != null ?
                "Access-Control-Allow-Origin: null\r\nAccess-Control-Allow-Methods: POST, OPTIONS\r\n" +
                "Access-Control-Allow-Headers: Authorization, Content-Type\r\nAccess-Control-Allow-Private-Network: true\r\n" +
                "Access-Control-Max-Age: 600\r\n" :
                "Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; " +
                "img-src data:; font-src data:; connect-src 'self'; frame-ancestors 'none'\r\n");
            byte[] headers = Encoding.ASCII.GetBytes(head + "\r\n");
            socket.Write(headers, 0, headers.Length);
            if (body.Length > 0) socket.Write(body, 0, body.Length);
        }
    }

    private object Phone(Json data, string op)
    {
        string token = Field(data, "token") as string;
        Team owner = null;
        if (!String.IsNullOrEmpty(token))
        {
            owner = teams.FirstOrDefault(t => t.Token == token);
            if (owner == null) return Error("token");
        }
        if (op == "join")
        {
            int id = TeamId(Field(data, "id"));
            Team target = teams.FirstOrDefault(t => t.Id == id);
            if (target == null) return Error("invalid");
            if (owner != target)
            {
                if (target.Token != null) return Error("taken");
                if (owner != null) return Error("token");
                target.Token = NewKey();
                owner = target;
            }
        }
        int mine = owner == null ? -1 : owner.Id;
        if (op == "status" && owner == null) unjoinedUntil = clock.ElapsedMilliseconds + 3500;
        if (op == "join") unjoinedUntil = 0;
        bool eligible = poll.Eligible.Contains(mine);
        bool drawing = owner != null && owner.Token == drawingToken;
        if (op == "reveal")
        {
            if (!drawing || !Object.Equals(Field(data, "drawingId"), drawingVersion)) return Error("closed");
        }
        else if (op == "vote")
        {
            if (owner == null) return Error("token");
            if (!eligible || poll.Phase != "poll" || poll.Round != Field(data, "round") as string) return Error("closed");
            if (!(Field(data, "choice") is bool)) return Error("invalid");
            if (TimeLeft() == 0) return Error("closed");
            poll.Votes[mine] = (bool)data["choice"];
        }
        else if (op != "status" && op != "join") return Error("invalid");
        if (owner != null) owner.LastSeen = clock.ElapsedMilliseconds;

        Json response = new Json {
            { "ok", true }, { "id", mine }, { "mode", phoneMode },
            { "teams", teams.Select(t => new { id = t.Id, name = t.Name, taken = t.Token != null }).ToArray() },
            { "leftMs", TimeLeft() }, { "phase", poll.Phase }, { "round", poll.Round },
            { "active", poll.Active }, { "eligible", eligible },
            { "question", poll.Question }, { "yes", poll.Yes }, { "no", poll.No },
            { "choice", poll.Votes.ContainsKey(mine) ? (object)poll.Votes[mine] : null },
            { "reason", poll.Reason }
        };
        if (op == "join") response["token"] = owner.Token;
        // Polls on the intended controller include only a card identifier.
        // The word is sent exclusively on an authenticated, explicit tap.
        if (drawing) response["drawingId"] = drawingVersion;
        if (op == "reveal") response["word"] = drawingWord;
        if (poll.Phase == "result")
        {
            response["answer"] = poll.Answer;
            response["winners"] = poll.Winners();
        }
        return response;
    }
}
