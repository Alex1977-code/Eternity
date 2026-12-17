// Eternity als Windows-Programm: ein Fenster mit der Edge-Anzeige (WebView2), die in Windows 11 steckt. Alle Spieldateien sind eingepackt.
// Gebaut von app/baue.mjs mit dem C#-Übersetzer, den jedes Windows mitbringt (deshalb nur C# 5).
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net.Http;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Eternity")]
[assembly: AssemblyProduct("Eternity")]
[assembly: AssemblyDescription("Eine Insel, erste Zellen und du als Gott")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]

static class Start
{
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr f);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr f, int wie);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr f);

    static Stream Teil(string name) { return Assembly.GetExecutingAssembly().GetManifestResourceStream(name); }
    public static byte[] Lies(string name) { using (Stream s = Teil(name)) { byte[] b = new byte[s.Length]; int n = 0; while (n < b.Length) n += s.Read(b, n, b.Length - n); return b; } }

    [STAThread]
    static void Main()
    {
        // Die Bausteine von WebView2 stecken im Programm selbst
        AppDomain.CurrentDomain.AssemblyResolve += delegate(object o, ResolveEventArgs e) { string n = new AssemblyName(e.Name).Name + ".dll"; using (Stream s = Teil(n)) if (s == null) return null; return Assembly.Load(Lies(n)); };
        Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
        string daten = Environment.GetEnvironmentVariable("ETERNITY_DATEN"); if (string.IsNullOrEmpty(daten)) daten = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Eternity");
        bool neu; using (Mutex m = new Mutex(true, "Eternity-" + daten.ToLowerInvariant().GetHashCode().ToString("x"), out neu))
        {
            if (!neu) { Vorholen(); return; }
            try { Los(daten); }
            catch (Exception e) { MessageBox.Show("Eternity konnte nicht starten.\n\n" + e.Message, "Eternity", MessageBoxButtons.OK, MessageBoxIcon.Error); }
        }
    }
    static void Los(string daten) { Application.Run(new Fenster(daten)); }
    // Läuft Eternity schon, kommt das vorhandene Fenster nach vorn
    static void Vorholen()
    {
        Process ich = Process.GetCurrentProcess();
        foreach (Process p in Process.GetProcessesByName(ich.ProcessName)) if (p.Id != ich.Id && p.MainWindowHandle != IntPtr.Zero) { if (IsIconic(p.MainWindowHandle)) ShowWindow(p.MainWindowHandle, 9); SetForegroundWindow(p.MainWindowHandle); return; }
    }
}

class Fenster : Form
{
    const string ADRESSE = "https://eternity.localhost/";      // nie ändern: Daran hängen die gespeicherten Welten
    static readonly Dictionary<string, string> TYP = new Dictionary<string, string> { { ".html", "text/html; charset=utf-8" }, { ".js", "text/javascript; charset=utf-8" }, { ".css", "text/css; charset=utf-8" }, { ".jpg", "image/jpeg" }, { ".png", "image/png" }, { ".svg", "image/svg+xml" }, { ".woff2", "font/woff2" }, { ".webp", "image/webp" }, { ".txt", "text/plain; charset=utf-8" }, { ".webmanifest", "application/manifest+json" } };
    static readonly string KI = (Environment.GetEnvironmentVariable("LMSTUDIO_URL") ?? "http://127.0.0.1:1234").TrimEnd('/');
    static readonly HttpClient netz = new HttpClient { Timeout = TimeSpan.FromMinutes(5) };

    readonly string daten; readonly WebView2 seite = new WebView2(); readonly byte[] paket; readonly Dictionary<string, int[]> dateien = new Dictionary<string, int[]>();
    bool darfZu, schliesst, voll; FormWindowState vorher; Rectangle lage; System.Windows.Forms.Timer notfalls;

    public Fenster(string daten)
    {
        this.daten = daten; Text = "Eternity"; BackColor = Color.FromArgb(4, 7, 10); MinimumSize = new Size(480, 400); StartPosition = FormStartPosition.Manual;
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); LageLaden();
        paket = Start.Lies("inhalt"); int anfang = BitConverter.ToInt32(paket, 0) + 4;
        foreach (string z in Encoding.UTF8.GetString(paket, 4, anfang - 4).Split('\n')) { string[] t = z.Split('\t'); dateien[t[0]] = new[] { anfang + int.Parse(t[1]), int.Parse(t[2]) }; }
        seite.Dock = DockStyle.Fill; seite.DefaultBackgroundColor = BackColor; Controls.Add(seite);
        seite.KeyDown += delegate(object o, KeyEventArgs e) { if (e.KeyCode == Keys.F11) { e.Handled = true; Vollbild(!voll); } };
        FormClosing += BeimSchliessen;
        Load += async delegate
        {
            string fehler = null; try { await Anzeigen(); }
            catch (WebView2RuntimeNotFoundException) { fehler = "Auf diesem Rechner fehlt „Microsoft Edge WebView2“. In Windows 11 ist es dabei, für Windows 10 gibt es es kostenlos bei Microsoft."; }
            catch (Exception e) { fehler = e.Message; }
            if (fehler != null) { MessageBox.Show(this, "Eternity konnte nicht starten.\n\n" + fehler, "Eternity", MessageBoxButtons.OK, MessageBoxIcon.Error); darfZu = true; Close(); }
        };
    }

    async Task Anzeigen()
    {
        // Der Lader von WebView2 muss als Datei vorliegen
        string lader = Path.Combine(daten, "lader"), dll = Path.Combine(lader, "WebView2Loader.dll"); byte[] b = Start.Lies("WebView2Loader.dll"); Directory.CreateDirectory(lader);
        if (!File.Exists(dll) || new FileInfo(dll).Length != b.Length) File.WriteAllBytes(dll, b); CoreWebView2Environment.SetLoaderDllFolderPath(lader);
        CoreWebView2EnvironmentOptions wie = new CoreWebView2EnvironmentOptions("--ignore-gpu-blocklist --force_high_performance_gpu --autoplay-policy=no-user-gesture-required");
        CoreWebView2Environment um = await CoreWebView2Environment.CreateAsync(null, Path.Combine(daten, "spiel"), wie); await seite.EnsureCoreWebView2Async(um);
        CoreWebView2 k = seite.CoreWebView2; CoreWebView2Settings s = k.Settings;
        s.AreDefaultContextMenusEnabled = false; s.AreDevToolsEnabled = false; s.IsStatusBarEnabled = false; s.IsZoomControlEnabled = false; s.AreBrowserAcceleratorKeysEnabled = false; s.IsPinchZoomEnabled = false; s.IsSwipeNavigationEnabled = false; s.IsGeneralAutofillEnabled = false; s.IsPasswordAutosaveEnabled = false;
        k.AddWebResourceRequestedFilter(ADRESSE + "*", CoreWebView2WebResourceContext.All);
        k.WebResourceRequested += async delegate(object o, CoreWebView2WebResourceRequestedEventArgs e)
        {
            string p = Uri.UnescapeDataString(new Uri(e.Request.Uri).AbsolutePath).TrimStart('/');
            if (p.StartsWith("api/")) { CoreWebView2Deferral warte = e.GetDeferral(); try { e.Response = await Sprache(um, p, e.Request); } finally { warte.Complete(); } return; }
            if (p == "") p = "index.html"; int[] w; string typ;
            if (!dateien.TryGetValue(p, out w)) { e.Response = um.CreateWebResourceResponse(new MemoryStream(), 404, "Not Found", ""); return; }
            if (!TYP.TryGetValue(Path.GetExtension(p), out typ)) typ = "application/octet-stream";
            e.Response = um.CreateWebResourceResponse(new MemoryStream(paket, w[0], w[1], false), 200, "OK", "Content-Type: " + typ + "\r\nCache-Control: no-store");
        };
        // Das Spiel bleibt unter sich, Verweise nach draußen öffnet der normale Browser
        k.NavigationStarting += delegate(object o, CoreWebView2NavigationStartingEventArgs e) { if (!e.Uri.StartsWith(ADRESSE)) { e.Cancel = true; Draussen(e.Uri); } };
        k.NewWindowRequested += delegate(object o, CoreWebView2NewWindowRequestedEventArgs e) { e.Handled = true; Draussen(e.Uri); };
        k.ContainsFullScreenElementChanged += delegate { Vollbild(k.ContainsFullScreenElement); };
        k.WebMessageReceived += delegate(object o, CoreWebView2WebMessageReceivedEventArgs e) { if (schliesst && e.TryGetWebMessageAsString() == "gesichert") Zu(); };
        k.ProcessFailed += delegate(object o, CoreWebView2ProcessFailedEventArgs e) { if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) k.Reload(); };
        k.DownloadStarting += delegate(object o, CoreWebView2DownloadStartingEventArgs e)
        {
            e.Handled = true; CoreWebView2Deferral warte = e.GetDeferral();
            BeginInvoke((Action)delegate { using (SaveFileDialog d = new SaveFileDialog { FileName = Path.GetFileName(e.ResultFilePath), Filter = "Eternity-Welt (*.json)|*.json|Alle Dateien|*.*", Title = "Welt sichern" }) { if (d.ShowDialog(this) == DialogResult.OK) e.ResultFilePath = d.FileName; else e.Cancel = true; } warte.Complete(); });
        };
        k.Navigate(ADRESSE); seite.Focus();
    }
    static void Draussen(string u) { if (Regex.IsMatch(u, "^https?://")) try { Process.Start(u); } catch { } }

    // ---------- Sprach-KI: reicht Fragen an LM Studio auf diesem Rechner weiter, wie server.mjs ----------
    static async Task<CoreWebView2WebResourceResponse> Sprache(CoreWebView2Environment um, string pfad, CoreWebView2WebResourceRequest frage)
    {
        JavaScriptSerializer js = new JavaScriptSerializer { MaxJsonLength = int.MaxValue }; int code = 200; object antwort;
        try
        {
            if (pfad == "api/ki/modelle")
            {
                using (CancellationTokenSource uhr = new CancellationTokenSource(4000)) using (HttpResponseMessage a = await netz.GetAsync(KI + "/api/v0/models", uhr.Token))
                {
                    if (!a.IsSuccessStatusCode) throw new Meldung("LM Studio antwortet mit " + (int)a.StatusCode);
                    Dictionary<string, object> d = js.Deserialize<Dictionary<string, object>>(await a.Content.ReadAsStringAsync()); List<object> l = new List<object>(); object liste;
                    if (d.TryGetValue("data", out liste)) foreach (object q in (System.Collections.IEnumerable)liste) { Dictionary<string, object> m = (Dictionary<string, object>)q; if ((Wert(m, "type") as string) != "embeddings") l.Add(new Dictionary<string, object> { { "id", Wert(m, "id") }, { "geladen", (Wert(m, "state") as string) == "loaded" } }); }
                    antwort = new Dictionary<string, object> { { "modelle", l } };
                }
            }
            else if (pfad == "api/ki/antwort" && frage.Method == "POST")
            {
                string t; using (StreamReader r = new StreamReader(frage.Content, Encoding.UTF8)) t = r.ReadToEnd(); Dictionary<string, object> f = js.Deserialize<Dictionary<string, object>>(t);
                Dictionary<string, object> an = new Dictionary<string, object> { { "model", Wert(f, "modell") }, { "messages", Wert(f, "nachrichten") }, { "temperature", 0.8 }, { "max_tokens", 1200 }, { "stream", false }, { "reasoning_effort", "none" }, { "chat_template_kwargs", new Dictionary<string, object> { { "enable_thinking", false } } } };
                using (HttpResponseMessage a = await netz.PostAsync(KI + "/v1/chat/completions", new StringContent(js.Serialize(an), Encoding.UTF8, "application/json")))
                {
                    Dictionary<string, object> d = null; try { d = js.Deserialize<Dictionary<string, object>>(await a.Content.ReadAsStringAsync()); } catch { }
                    if (!a.IsSuccessStatusCode || d == null) { object g = d == null ? null : Wert(d, "error"); Dictionary<string, object> gd = g as Dictionary<string, object>; throw new Meldung((gd != null ? Wert(gd, "message") as string : g as string) ?? "LM Studio antwortet mit " + (int)a.StatusCode); }
                    string text = ""; System.Collections.IList w = Wert(d, "choices") as System.Collections.IList; if (w != null && w.Count > 0) { Dictionary<string, object> n = Wert((Dictionary<string, object>)w[0], "message") as Dictionary<string, object>; if (n != null) text = Wert(n, "content") as string ?? ""; }
                    text = Regex.Replace(text, @"<think>[\s\S]*?</think>", "").Trim(); if (text == "") throw new Meldung("Das Modell hat keine Antwort geliefert."); antwort = new Dictionary<string, object> { { "text", text } };
                }
            }
            else { code = 404; antwort = new Dictionary<string, object> { { "fehler", "Unbekannt" } }; }
        }
        catch (Meldung e) { code = 502; antwort = new Dictionary<string, object> { { "fehler", e.Message } }; }
        catch (OperationCanceledException) { code = 502; antwort = new Dictionary<string, object> { { "fehler", "Zeitüberschreitung" } }; }
        catch (Exception) { code = 502; antwort = new Dictionary<string, object> { { "fehler", "LM Studio ist nicht erreichbar" } }; }
        return um.CreateWebResourceResponse(new MemoryStream(Encoding.UTF8.GetBytes(js.Serialize(antwort))), code, code == 200 ? "OK" : "Fehler", "Content-Type: application/json; charset=utf-8\r\nCache-Control: no-store");
    }
    static object Wert(Dictionary<string, object> d, string k) { object w; return d.TryGetValue(k, out w) ? w : null; }
    class Meldung : Exception { public Meldung(string t) : base(t) { } }

    // ---------- Schließen: erst speichern, dann zu ----------
    void BeimSchliessen(object o, FormClosingEventArgs e)
    {
        LageMerken(); if (darfZu || seite.CoreWebView2 == null) return; e.Cancel = e.CloseReason != CloseReason.WindowsShutDown; if (schliesst) return; schliesst = true;
        // Das Spiel speichert wie beim Verlassen der Seite und meldet sich, wenn alles liegt. Hängt es, geht das Fenster nach fünf Sekunden trotzdem zu
        seite.CoreWebView2.ExecuteScriptAsync("(async()=>{try{if(window.eternity&&!document.body.classList.contains('titel')){dispatchEvent(new Event('pagehide'));await eternity.sichern(false);}}catch(f){}chrome.webview.postMessage('gesichert');})()");
        notfalls = new System.Windows.Forms.Timer { Interval = 5000 }; notfalls.Tick += delegate { Zu(); }; notfalls.Start();
    }
    void Zu() { if (darfZu) return; darfZu = true; if (notfalls != null) notfalls.Stop(); BeginInvoke((Action)Close); }

    // ---------- Fenster: Größe merken, Vollbild mit F11 oder aus dem Menü ----------
    void Vollbild(bool an)
    {
        if (an == voll) return; voll = an;
        if (an) { vorher = WindowState; lage = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds; WindowState = FormWindowState.Normal; FormBorderStyle = FormBorderStyle.None; Bounds = Screen.FromRectangle(lage).Bounds; }
        else { FormBorderStyle = FormBorderStyle.Sizable; Bounds = lage; WindowState = vorher; if (seite.CoreWebView2 != null && seite.CoreWebView2.ContainsFullScreenElement) seite.CoreWebView2.ExecuteScriptAsync("document.exitFullscreen()"); }
    }
    string Merkzettel { get { return Path.Combine(daten, "fenster.txt"); } }
    void LageMerken() { try { Rectangle r = voll ? lage : WindowState == FormWindowState.Normal ? Bounds : RestoreBounds; bool gross = (voll ? vorher : WindowState) == FormWindowState.Maximized; Directory.CreateDirectory(daten); File.WriteAllText(Merkzettel, string.Join(" ", r.X, r.Y, r.Width, r.Height, gross ? 1 : 0)); } catch { } }
    void LageLaden()
    {
        Rectangle a = Screen.PrimaryScreen.WorkingArea; int b = Math.Min(1600, a.Width * 9 / 10), h = Math.Min(950, a.Height * 9 / 10); Bounds = new Rectangle(a.X + (a.Width - b) / 2, a.Y + (a.Height - h) / 2, b, h);
        try { string[] t = File.ReadAllText(Merkzettel).Split(' '); Rectangle r = new Rectangle(int.Parse(t[0]), int.Parse(t[1]), int.Parse(t[2]), int.Parse(t[3])); foreach (Screen s in Screen.AllScreens) if (Rectangle.Intersect(s.WorkingArea, r).Width > 200 && Rectangle.Intersect(s.WorkingArea, r).Height > 120) { Bounds = r; break; } if (t[4] == "1") WindowState = FormWindowState.Maximized; } catch { }
    }
}
