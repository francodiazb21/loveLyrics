// loveLyrics — programa de escritorio: muestra la letra que le manda la extensión flotando sobre el
// escritorio, sin ventana ni fondo, siempre encima y dejando pasar los clics.
// Lo abre el navegador (native messaging): mensajes JSON por stdin con 4 bytes de longitud delante.
// Se cierra solo cuando el navegador corta la conexión. Prueba sin navegador: LoveLyricsDesktop.exe --demo
// (con --lang=es o --lang=en, en ese idioma). Textos e idiomas: I18n.cs.
// El desfase de la letra se puede corregir desde la bandeja (±0,5 s) o arrastrando la letra («Ajustar la letra con
// el ratón»); el programa se lo devuelve a la extensión (setOffset), que lo guarda por canción.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Effects;
using System.Windows.Threading;
using static LoveLyrics.I18n;

namespace LoveLyrics;

static class Program
{
    [STAThread]
    static void Main(string[] args)
    {
        AppDomain.CurrentDomain.UnhandledException += (_, e) => LogError(e.ExceptionObject);
        var app = new Application { ShutdownMode = ShutdownMode.OnExplicitShutdown };
        app.DispatcherUnhandledException += (_, e) => { LogError(e.Exception); e.Handled = true; };
        bool demo = args.Contains("--demo");
        foreach (var a in args) if (a.StartsWith("--lang=")) Set(a[7..]);
        var win = new LyricsWindow();
        var host = new NativeHost(win);
        win.Host = host;
        if (demo) win.StartDemo(args.Contains("--grad"));
        else host.Start();
        app.Run();
    }

    /// <summary>Errores a %APPDATA%\loveLyrics\error.log (stdout es del navegador: no se puede escribir ahí).</summary>
    public static void LogError(object err)
    {
        try
        {
            string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "loveLyrics");
            Directory.CreateDirectory(dir);
            File.AppendAllText(Path.Combine(dir, "error.log"), $"[{DateTime.Now:yyyy-MM-dd HH:mm:ss}] {err}\n\n");
        }
        catch { }
    }
}

/// <summary>Canal con la extensión: stdin/stdout con mensajes JSON precedidos de su longitud.</summary>
sealed class NativeHost
{
    readonly LyricsWindow win;
    readonly Stream stdout = Console.OpenStandardOutput();
    readonly object writeLock = new();

    public NativeHost(LyricsWindow win) { this.win = win; }

    public void Start()
    {
        Send(new { type = "hello", version = "0.4.0" });
        var reader = new Thread(ReadLoop) { IsBackground = true, Name = "stdin" };
        reader.Start();
    }

    void ReadLoop()
    {
        using var stdin = Console.OpenStandardInput();
        var lenBuf = new byte[4];
        try
        {
            while (ReadExactly(stdin, lenBuf, 4))
            {
                int len = BitConverter.ToInt32(lenBuf, 0);
                if (len <= 0 || len > 16 * 1024 * 1024) break;
                var buf = new byte[len];
                if (!ReadExactly(stdin, buf, len)) break;
                string json = Encoding.UTF8.GetString(buf);
                win.Dispatcher.BeginInvoke(() => win.Handle(json));
            }
        }
        catch (IOException) { }
        // el navegador cerró la conexión
        win.Dispatcher.BeginInvoke(() => win.Quit());
    }

    static bool ReadExactly(Stream s, byte[] buf, int count)
    {
        int read = 0;
        while (read < count)
        {
            int n = s.Read(buf, read, count - read);
            if (n <= 0) return false;
            read += n;
        }
        return true;
    }

    public void Send(object msg)
    {
        try
        {
            var bytes = JsonSerializer.SerializeToUtf8Bytes(msg);
            lock (writeLock)
            {
                stdout.Write(BitConverter.GetBytes(bytes.Length), 0, 4);
                stdout.Write(bytes, 0, bytes.Length);
                stdout.Flush();
            }
        }
        catch (IOException) { }
    }
}

sealed record Line(double T, string Text);

/// <summary>Posición, tamaño (en píxeles reales de pantalla, para que valga con monitores de distinta
/// escala) y bloqueo, guardados en %APPDATA%\loveLyrics\desktop.json.</summary>
sealed class Prefs
{
    public int? X { get; set; }
    public int? Y { get; set; }
    public int? W { get; set; }
    public int? H { get; set; }
    public bool Locked { get; set; } = true;

    static string FilePath => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "loveLyrics", "desktop.json");

    public static Prefs Load()
    {
        try { return JsonSerializer.Deserialize<Prefs>(File.ReadAllText(FilePath)) ?? new Prefs(); }
        catch { return new Prefs(); }
    }

    public void Save()
    {
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(FilePath)!);
            File.WriteAllText(FilePath, JsonSerializer.Serialize(this, new JsonSerializerOptions { WriteIndented = true }));
        }
        catch { }
    }
}

sealed class LyricsWindow : Window
{
    public NativeHost? Host;

    // estado de la letra
    List<Line> lines = new();
    readonly List<TextBlock> blocks = new();
    int current = -2;
    double baseT;               // segundo de la letra en el último mensaje de estado
    bool playing;
    double rate = 1;
    readonly Stopwatch clock = new();
    bool hasContent;            // hay letra o un aviso que mostrar
    bool userHidden;            // «Ocultar la letra» en la bandeja

    // desfase (segundos; positivo = la letra va más tarde). Lo guarda la extensión por canción; aquí se ajusta y
    // se le manda. Tras un cambio local se corrige el desfase viejo de los mensajes que ya venían de camino.
    double offset;
    readonly Stopwatch offsetChanged = new();
    const double OffsetStep = 0.5, WheelStep = 0.1;

    // modo de la ventana: fijada (los clics la atraviesan), mover/cambiar tamaño, o ajustar la letra con el ratón
    enum Mode { Locked, Move, Adjust }
    Mode mode = Mode.Locked;
    bool dragging;
    double dragStartMouse, dragStartScroll;
    int dragIdx = -1;

    // apariencia (la manda la extensión)
    double fontSize = 28;
    Color textColor = Colors.White, textColor2 = Color.FromRgb(0xff, 0x6e, 0xb4);
    bool gradient;              // degradado de arriba abajo en cada frase: de textColor a textColor2
    Brush textBrush = Brushes.White;
    int context = 2;
    readonly DropShadowEffect outlineFx, haloFx;   // contorno fino y halo, del color que se elija (negro por defecto)
    readonly LinearGradientBrush fadeMask;

    readonly Prefs prefs = Prefs.Load();
    readonly Border root;
    readonly Canvas view;
    readonly Grid shadowHost, glowHost;
    readonly StackPanel list;
    readonly TranslateTransform scroll = new();
    readonly TextBlock status;
    readonly TextBlock hint;
    readonly TextBlock toast;
    readonly DispatcherTimer toastTimer;
    readonly System.Windows.Forms.NotifyIcon tray;
    readonly System.Windows.Forms.ContextMenuStrip menu;
    readonly System.Windows.Forms.ToolStripMenuItem moveItem, adjustItem, hideItem, offsetLabel, earlierItem, laterItem, resetOffsetItem, resetItem, quitItem;
    readonly DispatcherTimer saveTimer;
    IntPtr hwnd;

    static readonly Duration Anim = new(TimeSpan.FromMilliseconds(450));
    static readonly IEasingFunction Ease = new CubicEase { EasingMode = EasingMode.EaseOut };

    public LyricsWindow()
    {
        Title = "loveLyrics";
        WindowStyle = WindowStyle.None;
        AllowsTransparency = true;
        Background = Brushes.Transparent;
        Topmost = true;
        ShowInTaskbar = false;
        ShowActivated = false;
        ResizeMode = ResizeMode.NoResize;

        // --- contenido ---
        list = new StackPanel { RenderTransform = scroll };
        // dos sombras: un contorno fino y un halo, para leerse sobre cualquier fondo
        outlineFx = new DropShadowEffect { Color = Colors.Black, BlurRadius = 4, ShadowDepth = 0, Opacity = 1 };
        haloFx = new DropShadowEffect { Color = Colors.Black, BlurRadius = 14, ShadowDepth = 0, Opacity = 0.75 };
        list.Effect = outlineFx;
        shadowHost = new Grid { Effect = haloFx };
        shadowHost.Children.Add(list);
        glowHost = new Grid();      // capa exterior del resplandor (sin efecto si está apagado)
        glowHost.Children.Add(shadowHost);
        view = new Canvas { ClipToBounds = true };
        view.Children.Add(glowHost);
        // difuminado arriba y abajo. En coordenadas absolutas de la vista: con las relativas, WPF lo extendía sobre
        // toda la letra de la canción (el contenido del Canvas, no lo visible), y la frase actual salía apagada al
        // principio y al final de cada canción.
        fadeMask = new LinearGradientBrush
        {
            MappingMode = BrushMappingMode.Absolute,
            GradientStops =
            {
                new GradientStop(Colors.Transparent, 0), new GradientStop(Colors.Black, 0.2),
                new GradientStop(Colors.Black, 0.8), new GradientStop(Colors.Transparent, 1)
            }
        };
        view.OpacityMask = fadeMask;
        view.SizeChanged += (_, _) =>
        {
            glowHost.Width = view.ActualWidth;
            fadeMask.StartPoint = new Point(0, 0);
            fadeMask.EndPoint = new Point(0, view.ActualHeight);
            Dispatcher.BeginInvoke(() => ShowIndex(current, true), DispatcherPriority.Loaded);
        };

        status = new TextBlock
        {
            Foreground = Brushes.White, FontSize = 16, TextAlignment = TextAlignment.Center, TextWrapping = TextWrapping.Wrap,
            HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center, Opacity = 0.85,
            FontFamily = new FontFamily("Segoe UI"),
            Effect = new DropShadowEffect { Color = Colors.Black, BlurRadius = 6, ShadowDepth = 0, Opacity = 1 }
        };
        hint = new TextBlock
        {
            Foreground = Brushes.White, FontSize = 12, Opacity = 0.85, Margin = new Thickness(8), TextAlignment = TextAlignment.Center,
            TextWrapping = TextWrapping.Wrap, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Top,
            Effect = new DropShadowEffect { Color = Colors.Black, BlurRadius = 4, ShadowDepth = 0, Opacity = 1 }
        };
        // aviso breve del desfase (abajo), visible también con la ventana fijada
        toast = new TextBlock
        {
            Foreground = Brushes.White, FontSize = 14, FontWeight = FontWeights.SemiBold, Opacity = 0, Margin = new Thickness(8),
            Padding = new Thickness(10, 3, 10, 3), Background = new SolidColorBrush(Color.FromArgb(0x99, 0, 0, 0)),
            HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Bottom, IsHitTestVisible = false
        };
        toastTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1.6) };
        toastTimer.Tick += (_, _) => { toastTimer.Stop(); toast.BeginAnimation(OpacityProperty, new DoubleAnimation(0, Anim)); };
        var grid = new Grid();
        grid.Children.Add(view);
        grid.Children.Add(status);
        grid.Children.Add(hint);
        grid.Children.Add(toast);
        root = new Border { CornerRadius = new CornerRadius(12), BorderThickness = new Thickness(1), Child = grid };
        root.MouseLeftButtonDown += OnMouseDown;
        root.MouseMove += OnMouseMove;
        root.MouseLeftButtonUp += (_, _) => EndDrag(true);
        root.LostMouseCapture += (_, _) => EndDrag(false);
        root.MouseWheel += OnWheel;
        root.MouseRightButtonUp += (_, _) => { if (mode == Mode.Adjust) SetMode(Mode.Locked); };
        KeyDown += (_, e) => { if (e.Key == Key.Escape && mode != Mode.Locked) SetMode(Mode.Locked); };
        Content = root;

        // la posición real se aplica en píxeles de pantalla al crearse la ventana (RestorePosition)
        Width = 1000; Height = 240;
        Left = -32000; Top = -32000;

        saveTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(600) };
        saveTimer.Tick += (_, _) => { saveTimer.Stop(); SavePrefs(); };
        LocationChanged += (_, _) => { if (positioned) { saveTimer.Stop(); saveTimer.Start(); } };
        SizeChanged += (_, _) => { if (positioned) { saveTimer.Stop(); saveTimer.Start(); } };
        SourceInitialized += (_, _) => { hwnd = new WindowInteropHelper(this).Handle; ApplyLock(); RestorePosition(); };

        // --- icono de la bandeja ---
        offsetLabel = new System.Windows.Forms.ToolStripMenuItem { Enabled = false };
        earlierItem = new System.Windows.Forms.ToolStripMenuItem();
        earlierItem.Click += (_, _) => ChangeOffset(-OffsetStep);
        laterItem = new System.Windows.Forms.ToolStripMenuItem();
        laterItem.Click += (_, _) => ChangeOffset(+OffsetStep);
        resetOffsetItem = new System.Windows.Forms.ToolStripMenuItem();
        resetOffsetItem.Click += (_, _) => ChangeOffset(-offset);
        adjustItem = new System.Windows.Forms.ToolStripMenuItem();
        adjustItem.Click += (_, _) => SetMode(mode == Mode.Adjust ? Mode.Locked : Mode.Adjust);
        moveItem = new System.Windows.Forms.ToolStripMenuItem();
        moveItem.Click += (_, _) => SetMode(mode == Mode.Move ? Mode.Locked : Mode.Move);
        hideItem = new System.Windows.Forms.ToolStripMenuItem { CheckOnClick = true };
        hideItem.Click += (_, _) => { userHidden = hideItem.Checked; UpdateVisibility(); };
        resetItem = new System.Windows.Forms.ToolStripMenuItem();
        resetItem.Click += (_, _) => ResetPosition();
        quitItem = new System.Windows.Forms.ToolStripMenuItem();
        quitItem.Click += (_, _) => { Host?.Send(new { type = "bye" }); Quit(); };
        ApplyTexts();
        menu = new System.Windows.Forms.ContextMenuStrip();
        menu.Items.AddRange(new System.Windows.Forms.ToolStripItem[] {
            offsetLabel, earlierItem, laterItem, resetOffsetItem, adjustItem, new System.Windows.Forms.ToolStripSeparator(),
            moveItem, hideItem, resetItem, new System.Windows.Forms.ToolStripSeparator(), quitItem });
        menu.Opening += (_, _) => RefreshMenu();
        // los botones de desfase no cierran el menú: se pueden pulsar varias veces seguidas
        menu.Closing += (_, e) =>
        {
            if (e.CloseReason != System.Windows.Forms.ToolStripDropDownCloseReason.ItemClicked) return;
            var it = menu.GetItemAt(menu.PointToClient(System.Windows.Forms.Cursor.Position));
            if (it == earlierItem || it == laterItem || it == resetOffsetItem) e.Cancel = true;
        };
        tray = new System.Windows.Forms.NotifyIcon
        {
            Icon = LoadTrayIcon(), Text = "loveLyrics", Visible = true, ContextMenuStrip = menu
        };
        tray.DoubleClick += (_, _) => SetMode(mode == Mode.Locked ? Mode.Move : Mode.Locked);

        CompositionTarget.Rendering += OnFrame;
        SetMode(prefs.Locked ? Mode.Locked : Mode.Move, save: false);
        UpdateVisibility();
    }

    /// <summary>Textos fijos del menú en el idioma actual (los que cambian con el desfase, en RefreshMenu).</summary>
    void ApplyTexts()
    {
        earlierItem.Text = T("◀  Va tarde: adelantar 0,5 s");
        laterItem.Text = T("▶  Va antes: retrasar 0,5 s");
        resetOffsetItem.Text = T("↺  Quitar el desfase");
        adjustItem.Text = T("Ajustar la letra con el ratón…");
        moveItem.Text = T("Mover y cambiar tamaño");
        hideItem.Text = T("Ocultar la letra");
        resetItem.Text = T("Volver abajo al centro");
        quitItem.Text = T("Salir");
    }

    static System.Drawing.Icon LoadTrayIcon()
    {
        try { return new System.Drawing.Icon(Path.Combine(AppContext.BaseDirectory, "icon.ico"), 16, 16); }
        catch { return System.Drawing.SystemIcons.Application; }
    }

    // ---------------- mensajes de la extensión ----------------
    public void Handle(string json)
    {
        JsonElement m;
        try { m = JsonDocument.Parse(json).RootElement; } catch { return; }
        string type = Str(m, "type");
        switch (type)
        {
            case "config":
                if (Set(Str(m, "lang"))) { ApplyTexts(); RefreshMenu(); UpdateHint(); }
                if (m.TryGetProperty("fontSize", out var fs) && fs.TryGetDouble(out var f)) fontSize = Math.Clamp(f, 10, 120);
                if (m.TryGetProperty("context", out var cx) && cx.TryGetInt32(out var c)) context = Math.Clamp(c, 0, 6);
                textColor = ParseColor(Str(m, "color"), textColor);
                textColor2 = ParseColor(Str(m, "color2"), textColor2);
                gradient = m.TryGetProperty("gradient", out var gr) && gr.ValueKind == JsonValueKind.True;
                outlineFx.Color = ParseColor(Str(m, "outline"), outlineFx.Color);
                // resplandor exterior: el halo pasa a ser del color elegido y se le suma una capa más amplia y suave
                bool glow = m.TryGetProperty("glow", out var gl) && gl.ValueKind == JsonValueKind.True;
                double glowSize = m.TryGetProperty("glowSize", out var gs) && gs.TryGetDouble(out var gsv) ? Math.Clamp(gsv, 2, 60) : 16;
                if (glow)
                {
                    var gc = ParseColor(Str(m, "glowColor"), Color.FromRgb(0xff, 0x6e, 0xb4));
                    haloFx.Color = gc; haloFx.BlurRadius = glowSize; haloFx.Opacity = 1;
                    glowHost.Effect = new DropShadowEffect { Color = gc, BlurRadius = glowSize * 2, ShadowDepth = 0, Opacity = 0.7 };
                }
                else
                {
                    haloFx.Color = outlineFx.Color; haloFx.BlurRadius = 14; haloFx.Opacity = 0.75;
                    glowHost.Effect = null;
                }
                textBrush = gradient
                    ? new LinearGradientBrush(textColor, textColor2, 90)   // 90° = de arriba abajo, en cada frase
                    : new SolidColorBrush(textColor);
                textBrush.Freeze();
                RebuildLines();
                break;
            case "lyrics":
                var newLines = new List<Line>();
                if (m.TryGetProperty("lines", out var arr) && arr.ValueKind == JsonValueKind.Array)
                    foreach (var l in arr.EnumerateArray())
                        newLines.Add(new Line(l.TryGetProperty("t", out var t) && t.TryGetDouble(out var tv) ? tv : 0, Str(l, "text")));
                lines = newLines;
                offsetChanged.Reset();
                status.Text = "";
                hasContent = lines.Count > 0;
                RebuildLines();
                break;
            case "status":
                if (mode == Mode.Adjust) SetMode(Mode.Locked);
                lines = new List<Line>();
                RebuildLines();
                status.Text = Str(m, "text");
                hasContent = status.Text.Length > 0;
                break;
            case "state":
                baseT = m.TryGetProperty("t", out var st) && st.TryGetDouble(out var sv) ? sv : 0;
                playing = m.TryGetProperty("playing", out var p) && p.ValueKind == JsonValueKind.True;
                rate = m.TryGetProperty("rate", out var r) && r.TryGetDouble(out var rv) && rv > 0 ? rv : 1;
                if (m.TryGetProperty("offset", out var o) && o.TryGetDouble(out var ov))
                {
                    // un mensaje enviado antes de nuestro último cambio trae el desfase viejo: corregir su tiempo
                    if (offsetChanged.IsRunning && offsetChanged.Elapsed.TotalSeconds < 2.5 && Math.Abs(ov - offset) > 0.001)
                        baseT += ov - offset;
                    else offset = ov;
                }
                clock.Restart();
                break;
            case "hide":
                if (mode == Mode.Adjust) SetMode(Mode.Locked);
                lines = new List<Line>();
                RebuildLines();
                status.Text = "";
                hasContent = false;
                break;
        }
        UpdateVisibility();
    }

    static Color ParseColor(string s, Color def)
    {
        try { return s.Length > 0 ? (Color)ColorConverter.ConvertFromString(s) : def; } catch { return def; }
    }

    static string Str(JsonElement e, string name, string def = "") =>
        e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() ?? def : def;

    // ---------------- letra ----------------
    void RebuildLines()
    {
        list.Children.Clear();
        blocks.Clear();
        foreach (var l in lines)
        {
            var tb = new TextBlock
            {
                Text = l.Text, FontSize = fontSize, Foreground = textBrush, FontFamily = new FontFamily("Segoe UI"),
                FontWeight = FontWeights.SemiBold, TextAlignment = TextAlignment.Center, TextWrapping = TextWrapping.Wrap,
                Padding = new Thickness(8, fontSize * 0.1, 8, fontSize * 0.1), Opacity = 0,
                RenderTransformOrigin = new Point(0.5, 0.5), RenderTransform = new ScaleTransform(0.88, 0.88)
            };
            blocks.Add(tb);
            list.Children.Add(tb);
        }
        current = -2;
        // altura mínima para ver las frases pedidas (el usuario puede agrandarla)
        double need = fontSize * 1.55 * (context * 2 + 1) + 20;
        if (Height < need) Height = need;
        Dispatcher.BeginInvoke(() => ShowIndex(CurrentIndex(), true), DispatcherPriority.Loaded);
    }

    double Now() => baseT + (playing ? clock.Elapsed.TotalSeconds * rate : 0);

    int CurrentIndex()
    {
        double t = Now();
        int lo = 0, hi = lines.Count - 1, ans = -1;
        while (lo <= hi)
        {
            int mid = (lo + hi) >> 1;
            if (lines[mid].T <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
        }
        return ans;
    }

    void OnFrame(object? sender, EventArgs e)
    {
        if (blocks.Count == 0 || !IsVisible || dragging) return;
        int idx = CurrentIndex();
        if (idx != current) ShowIndex(idx, false);
    }

    static readonly double[] Fade = { 1, 0.5, 0.26, 0.14, 0.09, 0.06, 0.04 };

    /// <summary>Centra la frase idx y aplica la transparencia según la distancia.</summary>
    void ShowIndex(int idx, bool force)
    {
        if (blocks.Count == 0) return;
        if (idx == current && !force) return;
        current = idx;
        ApplyStyles(idx);
        scroll.BeginAnimation(TranslateTransform.YProperty,
            new DoubleAnimation(ScrollFor(idx), force ? new Duration(TimeSpan.Zero) : Anim) { EasingFunction = Ease });
    }

    /// <summary>Transparencia y tamaño de cada frase según su distancia a idx.</summary>
    void ApplyStyles(int idx)
    {
        for (int i = 0; i < blocks.Count; i++)
        {
            int d = Math.Abs(i - idx);
            double op = d <= context ? Fade[Math.Min(d, Fade.Length - 1)] : 0;
            double sc = d == 0 ? 1 : 0.88;
            var tb = blocks[i];
            tb.FontWeight = d == 0 ? FontWeights.Bold : FontWeights.SemiBold;
            tb.BeginAnimation(OpacityProperty, new DoubleAnimation(op, Anim) { EasingFunction = Ease });
            var s = (ScaleTransform)tb.RenderTransform;
            s.BeginAnimation(ScaleTransform.ScaleXProperty, new DoubleAnimation(sc, Anim) { EasingFunction = Ease });
            s.BeginAnimation(ScaleTransform.ScaleYProperty, new DoubleAnimation(sc, Anim) { EasingFunction = Ease });
        }
    }

    /// <summary>Desplazamiento que deja la frase idx en el centro (por suma de alturas: no le afecta la escala).</summary>
    double ScrollFor(int idx)
    {
        list.UpdateLayout();
        var target = blocks[Math.Max(0, idx)];
        double y = 0;
        for (int i = 0; i < Math.Max(0, idx); i++) y += blocks[i].ActualHeight;
        double center = idx < 0 ? -target.ActualHeight / 2 : y + target.ActualHeight / 2;
        return view.ActualHeight / 2 - center;
    }

    /// <summary>Frase cuyo centro queda más cerca del centro de la vista con el desplazamiento dado.</summary>
    int NearestToCenter(double scrollY)
    {
        double mid = view.ActualHeight / 2, y = 0, best = double.MaxValue;
        int ans = 0;
        for (int i = 0; i < blocks.Count; i++)
        {
            double h = blocks[i].ActualHeight, d = Math.Abs(scrollY + y + h / 2 - mid);
            if (d < best) { best = d; ans = i; }
            y += h;
        }
        return ans;
    }

    // ---------------- desfase ----------------
    /// <summary>Suma delta segundos al desfase (positivo = la letra va más tarde), lo aplica ya y se lo manda a la
    /// extensión para que lo guarde con la canción.</summary>
    void ChangeOffset(double delta)
    {
        double next = Math.Clamp(Math.Round((offset + delta) * 10) / 10, -60, 60);
        double d = next - offset;
        if (Math.Abs(d) > 0.001)
        {
            // el tiempo de la letra es el del vídeo menos el desfase
            baseT -= d;
            offset = next;
            offsetChanged.Restart();
            Host?.Send(new { type = "setOffset", value = offset });
            if (!dragging) ShowIndex(CurrentIndex(), false);
        }
        RefreshMenu();
        ShowToast();
    }

    static string Secs(double s) => Num(Math.Abs(s)) + " s";
    static string FormatOffset(double s) => Math.Abs(s) < 0.05 ? "0 s" : (s > 0 ? "+" : "−") + Secs(s);

    string OffsetText() => Math.Abs(offset) < 0.05 ? T("Letra sin desfase")
        : offset < 0 ? T("Letra adelantada {0}", Secs(offset)) : T("Letra retrasada {0}", Secs(offset));

    void ShowToast()
    {
        toast.Text = OffsetText();
        toast.BeginAnimation(OpacityProperty, new DoubleAnimation(1, new Duration(TimeSpan.FromMilliseconds(120))));
        toastTimer.Stop(); toastTimer.Start();
        if (mode == Mode.Adjust) UpdateHint();
    }

    void RefreshMenu()
    {
        bool has = lines.Count > 0;
        offsetLabel.Text = has ? T("Desfase de la letra: {0}", FormatOffset(offset)) : T("Desfase: no hay letra cargada");
        earlierItem.Enabled = laterItem.Enabled = adjustItem.Enabled = has;
        resetOffsetItem.Enabled = has && Math.Abs(offset) > 0.001;
        adjustItem.Checked = mode == Mode.Adjust;
        moveItem.Checked = mode == Mode.Move;
    }

    // ---------------- ratón ----------------
    void OnMouseDown(object sender, MouseButtonEventArgs e)
    {
        if (e.ButtonState != MouseButtonState.Pressed) return;
        if (mode == Mode.Move) { DragMove(); return; }
        if (mode != Mode.Adjust || blocks.Count == 0) return;
        // «agarrar» la letra: se congela donde está y sigue al ratón
        double y = scroll.Y;
        scroll.BeginAnimation(TranslateTransform.YProperty, null);
        scroll.Y = y;
        dragStartScroll = y;
        dragStartMouse = e.GetPosition(root).Y;
        dragIdx = -1;
        dragging = true;
        root.CaptureMouse();
        e.Handled = true;
    }

    void OnMouseMove(object sender, MouseEventArgs e)
    {
        if (!dragging) return;
        scroll.Y = dragStartScroll + e.GetPosition(root).Y - dragStartMouse;
        int idx = NearestToCenter(scroll.Y);
        if (idx != dragIdx) { dragIdx = idx; ApplyStyles(idx); }
    }

    /// <summary>Al soltar: la frase que quedó en el centro pasa a ser la que suena ahora.</summary>
    void EndDrag(bool apply)
    {
        if (!dragging) return;
        dragging = false;
        if (root.IsMouseCaptured) root.ReleaseMouseCapture();
        bool moved = Math.Abs(scroll.Y - dragStartScroll) > 4;
        if (apply && moved && blocks.Count > 0)
        {
            int idx = NearestToCenter(scroll.Y);
            // un poco después del inicio de la frase, para que no salte a la anterior por redondeo
            if (idx != CurrentIndex()) ChangeOffset(Now() - (lines[idx].T + 0.15));
        }
        current = -2;
        ShowIndex(CurrentIndex(), false);
    }

    void OnWheel(object sender, MouseWheelEventArgs e)
    {
        if (mode != Mode.Adjust || lines.Count == 0) return;
        // rueda hacia abajo = la letra avanza (se adelanta); hacia arriba = se retrasa
        ChangeOffset(e.Delta < 0 ? -WheelStep : WheelStep);
        e.Handled = true;
    }

    // ---------------- ventana ----------------
    const int GWL_EXSTYLE = -20;
    const int WS_EX_TRANSPARENT = 0x20, WS_EX_TOOLWINDOW = 0x80, WS_EX_LAYERED = 0x80000, WS_EX_NOACTIVATE = 0x08000000;
    [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr hWnd, int nIndex);
    [DllImport("user32.dll")] static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);

    /// <summary>Fijada, mover/cambiar tamaño o ajustar la letra. Solo «fijada» y «mover» se recuerdan.</summary>
    void SetMode(Mode m, bool save = true)
    {
        if (m == Mode.Adjust && lines.Count == 0) m = Mode.Locked;
        EndDrag(false);
        mode = m;
        bool locked = m == Mode.Locked;
        if (m != Mode.Adjust) prefs.Locked = locked;
        root.Background = locked ? Brushes.Transparent : new SolidColorBrush(Color.FromArgb(0x66, 0, 0, 0));
        root.BorderBrush = locked ? Brushes.Transparent
            : new SolidColorBrush(m == Mode.Adjust ? Color.FromArgb(0xcc, 0xff, 0x6e, 0xb4) : Color.FromArgb(0x99, 0xff, 0xff, 0xff));
        ResizeMode = m == Mode.Move ? ResizeMode.CanResizeWithGrip : ResizeMode.NoResize;
        root.Cursor = m == Mode.Adjust ? Cursors.SizeNS : null;
        hint.Visibility = locked ? Visibility.Collapsed : Visibility.Visible;
        UpdateHint();
        ApplyLock();
        UpdateVisibility();
        RefreshMenu();
        if (m == Mode.Adjust) { Activate(); ShowToast(); }
        if (save && m != Mode.Adjust) SavePrefs();
    }

    void UpdateHint() => hint.Text = mode == Mode.Adjust
        ? T("{0} · arrastra la letra hasta la frase que está sonando y suelta · rueda: ±0,1 s · Esc o clic derecho para terminar", OffsetText())
        : T("Arrastra para mover · cambia el tamaño desde la esquina · doble clic en el icono de la bandeja para fijar");

    /// <summary>Fijada: los clics la atraviesan y nunca toma el foco. Si no, recibe el ratón.</summary>
    void ApplyLock()
    {
        if (hwnd == IntPtr.Zero) return;
        int ex = GetWindowLong(hwnd, GWL_EXSTYLE) | WS_EX_LAYERED | WS_EX_TOOLWINDOW;
        ex = mode == Mode.Locked ? ex | WS_EX_TRANSPARENT | WS_EX_NOACTIVATE : ex & ~WS_EX_TRANSPARENT & ~WS_EX_NOACTIVATE;
        SetWindowLong(hwnd, GWL_EXSTYLE, ex);
    }

    void UpdateVisibility()
    {
        // con el vídeo en pausa (o un anuncio) la letra se oculta y vuelve al darle a play; los avisos
        // («Buscando…») y los modos mover/ajustar siguen visibles
        bool paused = !playing && lines.Count > 0;
        bool show = !userHidden && ((hasContent && !paused) || mode != Mode.Locked);
        if (show && !IsVisible) { Show(); Topmost = false; Topmost = true; }
        else if (!show && IsVisible) Hide();
    }

    // ---- posición en píxeles reales (WPF usa unidades escaladas que no cuadran entre monitores con distinta escala) ----
    [StructLayout(LayoutKind.Sequential)] struct RECT { public int L, T, R, B; }
    [StructLayout(LayoutKind.Sequential)] struct POINT { public int X, Y; }
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr hWnd, out RECT r);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr hWnd, IntPtr after, int x, int y, int w, int h, uint flags);
    [DllImport("user32.dll")] static extern IntPtr MonitorFromPoint(POINT pt, uint flags);
    [DllImport("shcore.dll")] static extern int GetDpiForMonitor(IntPtr mon, int type, out uint dpiX, out uint dpiY);
    const uint SWP_NOZORDER = 0x4, SWP_NOACTIVATE = 0x10;
    bool positioned;

    static double PrimaryScale()
    {
        try
        {
            var b = System.Windows.Forms.Screen.PrimaryScreen!.Bounds;
            var mon = MonitorFromPoint(new POINT { X = b.Left + 1, Y = b.Top + 1 }, 2);
            return GetDpiForMonitor(mon, 0, out uint dx, out _) == 0 ? dx / 96.0 : 1;
        }
        catch { return 1; }
    }

    void RestorePosition()
    {
        var r = new System.Drawing.Rectangle(prefs.X ?? 0, prefs.Y ?? 0, prefs.W ?? 0, prefs.H ?? 0);
        bool onScreen = prefs.X.HasValue && r.Width > 50 && r.Height > 30 &&
            System.Windows.Forms.Screen.AllScreens.Any(s => s.WorkingArea.IntersectsWith(r));
        if (onScreen) SetWindowPos(hwnd, IntPtr.Zero, r.X, r.Y, r.Width, r.Height, SWP_NOZORDER | SWP_NOACTIVATE);
        else MoveToDefault();
        positioned = true;
    }

    /// <summary>Abajo al centro de la pantalla principal.</summary>
    void MoveToDefault()
    {
        var wa = System.Windows.Forms.Screen.PrimaryScreen!.WorkingArea;
        double sc = PrimaryScale();
        int w = (int)Math.Min(wa.Width * 0.9, 1000 * sc);
        int h = (int)(Math.Max(240, fontSize * 1.55 * (context * 2 + 1) + 20) * sc);
        SetWindowPos(hwnd, IntPtr.Zero, wa.Left + (wa.Width - w) / 2, wa.Bottom - h - (int)(50 * sc), w, h, SWP_NOZORDER | SWP_NOACTIVATE);
    }

    void ResetPosition()
    {
        if (hwnd == IntPtr.Zero) return;
        MoveToDefault();
        SavePrefs();
    }

    void SavePrefs()
    {
        if (hwnd != IntPtr.Zero && positioned && GetWindowRect(hwnd, out var r))
        {
            prefs.X = r.L; prefs.Y = r.T; prefs.W = r.R - r.L; prefs.H = r.B - r.T;
        }
        prefs.Save();
    }

    public void Quit()
    {
        SavePrefs();
        tray.Visible = false;
        tray.Dispose();
        Application.Current.Shutdown();
    }

    // ---------------- demo (sin navegador) ----------------
    public void StartDemo(bool grad)
    {
        Handle(grad ? """{"type":"config","fontSize":30,"color":"#ffffff","color2":"#ff6eb4","gradient":true,"outline":"#2a0018","glow":true,"glowColor":"#ff2d8a","glowSize":16,"context":2}"""
            : """{"type":"config","fontSize":30,"color":"#ffffff","context":2}""");
        var demo = new[] { T("loveLyrics · modo de prueba"), T("La letra flota sobre el escritorio"), T("sin ventana y sin fondo"), T("la frase actual se ve entera"), T("y las demás se desvanecen"), T("doble clic en el icono de la bandeja"), T("para moverla a otra pantalla"), "♪" };
        var payload = new { type = "lyrics", lines = demo.Select((t, i) => new { t = i * 2.5, text = t }) };
        Handle(JsonSerializer.Serialize(payload));
        Handle("""{"type":"state","t":0,"playing":true,"rate":1}""");
        var loop = new DispatcherTimer { Interval = TimeSpan.FromSeconds(demo.Length * 2.5) };
        loop.Tick += (_, _) => Handle(JsonSerializer.Serialize(new { type = "state", t = -offset, playing = true, rate = 1, offset }));
        loop.Start();
    }
}
