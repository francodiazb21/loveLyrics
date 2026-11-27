# Abre Paint en blanco y lo maximiza en la Kamvas 13 (otro programa delante para la escena 6). Guarda su PID.
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class W {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int cx, int cy, uint f);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
}
'@
[W]::SetProcessDpiAwarenessContext([IntPtr]-4) | Out-Null
$antes = @(Get-Process mspaint -ErrorAction SilentlyContinue | ForEach-Object Id)
Start-Process mspaint
$p = $null
for ($i = 0; $i -lt 40 -and -not $p; $i++) {
  Start-Sleep -Milliseconds 250
  $p = Get-Process mspaint -ErrorAction SilentlyContinue | Where-Object { $antes -notcontains $_.Id -and $_.MainWindowHandle -ne 0 } | Select-Object -First 1
}
if (-not $p) { 'no se encontró la ventana de Paint'; exit 1 }
$h = $p.MainWindowHandle
[W]::ShowWindow($h, 9) | Out-Null                          # restaurar
[W]::SetWindowPos($h, [IntPtr]::Zero, 104, 1180, 1400, 800, 0x0040) | Out-Null
[W]::ShowWindow($h, 3) | Out-Null                          # maximizar en ese monitor
[W]::SetForegroundWindow($h) | Out-Null
$p.Id | Out-File "$PSScriptRoot\paint.pid" -Encoding ascii
"Paint $($p.Id) en la Kamvas"
