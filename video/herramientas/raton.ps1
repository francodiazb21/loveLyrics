# Mueve el ratón real (coordenadas físicas de Windows): -Puntos "x,y;x,y@ms;x,y@ms" (ms = tiempo del tramo, curva suave).
#   por defecto  arrastre: pulsa en el primer punto y suelta en el último
#   -SinPulsar   solo mueve
#   -Clic        mueve y hace clic en el último punto
param([string]$Puntos, [switch]$SinPulsar, [switch]$Clic)
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class R {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e);
}
'@
[R]::SetProcessDpiAwarenessContext([IntPtr]-4) | Out-Null
$arrastre = -not $SinPulsar -and -not $Clic
$ps = $Puntos.Split(';') | ForEach-Object { $a = $_.Split('@'); $xy = $a[0].Split(','); [pscustomobject]@{ X = [int]$xy[0]; Y = [int]$xy[1]; Ms = if ($a.Count -gt 1) { [int]$a[1] } else { 0 } } }
$x = $ps[0].X; $y = $ps[0].Y
[R]::SetCursorPos($x, $y) | Out-Null; Start-Sleep -Milliseconds 400
if ($arrastre) { [R]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 150 }   # botón abajo
for ($i = 1; $i -lt $ps.Count; $i++) {
  $p = $ps[$i]; $n = [Math]::Max(1, [int]($p.Ms / 16))
  for ($k = 1; $k -le $n; $k++) {
    $t = $k / $n; $e = 0.5 - [Math]::Cos($t * [Math]::PI) / 2               # suave al empezar y al terminar
    [R]::SetCursorPos([int]($x + ($p.X - $x) * $e), [int]($y + ($p.Y - $y) * $e)) | Out-Null
    Start-Sleep -Milliseconds 16
  }
  $x = $p.X; $y = $p.Y; Start-Sleep -Milliseconds 250
}
if ($arrastre) { [R]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero) }                                    # botón arriba
if ($Clic) { [R]::mouse_event(0x0002, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 90; [R]::mouse_event(0x0004, 0, 0, 0, [UIntPtr]::Zero) }
