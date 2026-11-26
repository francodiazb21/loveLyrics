// loveLyrics — programa de escritorio: muestra la letra que le manda la extensión flotando sobre el
// escritorio, sin ventana ni fondo, siempre encima y dejando pasar los clics.
// Lo abre el navegador (native messaging): mensajes JSON por stdin con 4 bytes de longitud delante.
// Se cierra solo cuando el navegador corta la conexión. Prueba sin navegador: LoveLyricsDesktop.exe --demo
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
        var win = new LyricsWindow();
        var host = new NativeHost(win);
        win.Host = host;
        if (demo) win.StartDemo();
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
        Send(new { type = "hello", version = "0.2.0" });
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

    // apariencia (la manda la extensión)
    double fontSize = 28;
    Brush textBrush = Brushes.White;
    int context = 2;

    readonly Prefs prefs = Prefs.Load();
    readonly Border root;
    readonly Canvas view;
    readonly Grid shadowHost;
    readonly StackPanel list;
    readonly TranslateTransform scroll = new();
    readonly TextBlock status;
    readonly TextBlock hint;
    readonly System.Windows.Forms.NotifyIcon tray;
    readonly System.Windows.Forms.ToolStripMenuItem moveItem, hideItem;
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
        list.Effect = new DropShadowEffect { Color = Colors.Black, BlurRadius = 4, ShadowDepth = 0, Opacity = 1 };
        shadowHost = new Grid { Effect = new DropShadowEffect { Color = Colors.Black, BlurRadius = 14, ShadowDepth = 0, Opacity = 0.75 } };
        shadowHost.Children.Add(list);
        view = new Canvas { ClipToBounds = true };
        view.Children.Add(shadowHost);
        view.OpacityMask = new LinearGradientBrush
        {
            StartPoint = new Point(0, 0), EndPoint = new Point(0, 1),
            GradientStops =
            {
                new GradientStop(Colors.Transparent, 0), new GradientStop(Colors.Black, 0.2),
                new GradientStop(Colors.Black, 0.8), new GradientStop(Colors.Transparent, 1)
            }
        };
        view.SizeChanged += (_, _) => { shadowHost.Width = view.ActualWidth; Dispatcher.BeginInvoke(() => ShowIndex(current, true), DispatcherPriority.Loaded); };

        status = new TextBlock
        {
            Foreground = Brushes.White, FontSize = 16, TextAlignment = TextAlignment.Center, TextWrapping = TextWrapping.Wrap,
            HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center, Opacity = 0.85,
            FontFamily = new FontFamily("Segoe UI"),
            Effect = new DropShadowEffect { Color = Colors.Black, BlurRadius = 6, ShadowDepth = 0, Opacity = 1 }
        };
        hint = new TextBlock
        {
            Text = "Arrastra para mover · cambia el tamaño desde la esquina · doble clic en el icono de la bandeja para fijar",
            Foreground = Brushes.White, FontSize = 12, Opacity = 0.8, Margin = new Thickness(8),
            HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Top
        };
        var grid = new Grid();
        grid.Children.Add(view);
        grid.Children.Add(status);
        grid.Children.Add(hint);
        root = new Border { CornerRadius = new CornerRadius(12), BorderThickness = new Thickness(1), Child = grid };
        root.MouseLeftButtonDown += (_, e) => { if (!prefs.Locked && e.ButtonState == MouseButtonState.Pressed) DragMove(); };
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
        moveItem = new System.Windows.Forms.ToolStripMenuItem("Mover y cambiar tamaño") { CheckOnClick = true };
        moveItem.Click += (_, _) => SetLocked(!moveItem.Checked);
        hideItem = new System.Windows.Forms.ToolStripMenuItem("Ocultar la letra") { CheckOnClick = true };
        hideItem.Click += (_, _) => { userHidden = hideItem.Checked; UpdateVisibility(); };
        var resetItem = new System.Windows.Forms.ToolStripMenuItem("Volver abajo al centro");
        resetItem.Click += (_, _) => ResetPosition();
        var quitItem = new System.Windows.Forms.ToolStripMenuItem("Salir");
        quitItem.Click += (_, _) => { Host?.Send(new { type = "bye" }); Quit(); };
        var menu = new System.Windows.Forms.ContextMenuStrip();
        menu.Items.AddRange(new System.Windows.Forms.ToolStripItem[] { moveItem, hideItem, resetItem, new System.Windows.Forms.ToolStripSeparator(), quitItem });
        tray = new System.Windows.Forms.NotifyIcon
        {
            Icon = LoadTrayIcon(), Text = "loveLyrics", Visible = true, ContextMenuStrip = menu
        };
        tray.DoubleClick += (_, _) => SetLocked(!prefs.Locked);

        CompositionTarget.Rendering += OnFrame;
        SetLocked(prefs.Locked, save: false);
        UpdateVisibility();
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
                if (m.TryGetProperty("fontSize", out var fs) && fs.TryGetDouble(out var f)) fontSize = Math.Clamp(f, 10, 120);
                if (m.TryGetProperty("context", out var cx) && cx.TryGetInt32(out var c)) context = Math.Clamp(c, 0, 6);
                try { textBrush = new SolidColorBrush((Color)ColorConverter.ConvertFromString(Str(m, "color", "#ffffff"))); } catch { }
                RebuildLines();
                break;
            case "lyrics":
                var newLines = new List<Line>();
                if (m.TryGetProperty("lines", out var arr) && arr.ValueKind == JsonValueKind.Array)
                    foreach (var l in arr.EnumerateArray())
                        newLines.Add(new Line(l.TryGetProperty("t", out var t) && t.TryGetDouble(out var tv) ? tv : 0, Str(l, "text")));
                lines = newLines;
                status.Text = "";
                hasContent = lines.Count > 0;
                RebuildLines();
                break;
            case "status":
                lines = new List<Line>();
                RebuildLines();
                status.Text = Str(m, "text");
                hasContent = status.Text.Length > 0;
                break;
            case "state":
                baseT = m.TryGetProperty("t", out var st) && st.TryGetDouble(out var sv) ? sv : 0;
                playing = m.TryGetProperty("playing", out var p) && p.ValueKind == JsonValueKind.True;
                rate = m.TryGetProperty("rate", out var r) && r.TryGetDouble(out var rv) && rv > 0 ? rv : 1;
                clock.Restart();
                break;
            case "hide":
                lines = new List<Line>();
                RebuildLines();
                status.Text = "";
                hasContent = false;
                break;
        }
        UpdateVisibility();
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
        if (blocks.Count == 0 || !IsVisible) return;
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
        list.UpdateLayout();
        // posición vertical por suma de alturas (no le afecta la escala animada)
        var target = blocks[Math.Max(0, idx)];
        double y = 0;
        for (int i = 0; i < Math.Max(0, idx); i++) y += blocks[i].ActualHeight;
        double center = idx < 0 ? -target.ActualHeight / 2 : y + target.ActualHeight / 2;
        scroll.BeginAnimation(TranslateTransform.YProperty,
            new DoubleAnimation(view.ActualHeight / 2 - center, force ? new Duration(TimeSpan.Zero) : Anim) { EasingFunction = Ease });
    }

    // ---------------- ventana ----------------
    const int GWL_EXSTYLE = -20;
    const int WS_EX_TRANSPARENT = 0x20, WS_EX_TOOLWINDOW = 0x80, WS_EX_LAYERED = 0x80000, WS_EX_NOACTIVATE = 0x08000000;
    [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr hWnd, int nIndex);
    [DllImport("user32.dll")] static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);

    void SetLocked(bool locked, bool save = true)
    {
        prefs.Locked = locked;
        moveItem.Checked = !locked;
        root.Background = locked ? Brushes.Transparent : new SolidColorBrush(Color.FromArgb(0x66, 0, 0, 0));
        root.BorderBrush = locked ? Brushes.Transparent : new SolidColorBrush(Color.FromArgb(0x99, 0xff, 0xff, 0xff));
        ResizeMode = locked ? ResizeMode.NoResize : ResizeMode.CanResizeWithGrip;
        hint.Visibility = locked ? Visibility.Collapsed : Visibility.Visible;
        ApplyLock();
        UpdateVisibility();
        if (save) SavePrefs();
    }

    /// <summary>Fijada: los clics la atraviesan y nunca toma el foco. Desbloqueada: se puede arrastrar.</summary>
    void ApplyLock()
    {
        if (hwnd == IntPtr.Zero) return;
        int ex = GetWindowLong(hwnd, GWL_EXSTYLE) | WS_EX_LAYERED | WS_EX_TOOLWINDOW;
        ex = prefs.Locked ? ex | WS_EX_TRANSPARENT | WS_EX_NOACTIVATE : ex & ~WS_EX_TRANSPARENT & ~WS_EX_NOACTIVATE;
        SetWindowLong(hwnd, GWL_EXSTYLE, ex);
    }

    void UpdateVisibility()
    {
        bool show = !userHidden && (hasContent || !prefs.Locked);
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
    public void StartDemo()
    {
        Handle("""{"type":"config","fontSize":30,"color":"#ffffff","context":2}""");
        var demo = new[] { "loveLyrics · modo de prueba", "La letra flota sobre el escritorio", "sin ventana y sin fondo", "la frase actual se ve entera", "y las demás se desvanecen", "doble clic en el icono de la bandeja", "para moverla a otra pantalla", "♪" };
        var payload = new { type = "lyrics", lines = demo.Select((t, i) => new { t = i * 2.5, text = t }) };
        Handle(JsonSerializer.Serialize(payload));
        Handle("""{"type":"state","t":0,"playing":true,"rate":1}""");
        var loop = new DispatcherTimer { Interval = TimeSpan.FromSeconds(demo.Length * 2.5) };
        loop.Tick += (_, _) => Handle("""{"type":"state","t":0,"playing":true,"rate":1}""");
        loop.Start();
    }
}
