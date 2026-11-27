# Escribe la posición real del ratón (píxeles físicos) cada ~33 ms: «ms_epoch x y» por línea, hasta que lo cierren.
# Lo lanza nav/comun.js durante cada toma para resaltar el cursor y acercar la imagen siguiéndolo en el montaje.
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class C {
  [StructLayout(LayoutKind.Sequential)] public struct P { public int X; public int Y; }
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out P p);
  [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int k);
}
'@
[C]::SetProcessDpiAwarenessContext([IntPtr]-4) | Out-Null
$p = New-Object C+P
while ($true) {
  [C]::GetCursorPos([ref]$p) | Out-Null
  $b = if ([C]::GetAsyncKeyState(1) -band 0x8000) { 1 } else { 0 }   # botón izquierdo pulsado
  [Console]::Out.WriteLine("$([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()) $($p.X) $($p.Y) $b")
  [Console]::Out.Flush()
  Start-Sleep -Milliseconds 33
}
