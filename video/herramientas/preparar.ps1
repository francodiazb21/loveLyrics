# Prepara la grabación de la letra sobre el escritorio en la Kamvas 13 (y deshace con -Deshacer).
param([switch]$Deshacer, [switch]$Mover)
$S = $PSScriptRoot
$cfg = "$env:APPDATA\loveLyrics\desktop.json"
$bak = "$S\desktop.json.respaldo"
$keys = @('HKCU:\Software\Google\Chrome for Testing\NativeMessagingHosts\com.lovelyrics.desktop',
          'HKCU:\Software\Chromium\NativeMessagingHosts\com.lovelyrics.desktop')
$manifest = "$env:LOCALAPPDATA\loveLyrics\desktop\com.lovelyrics.desktop.json"
if ($Deshacer) {
  if (Test-Path $bak) { Copy-Item $bak $cfg -Force; Remove-Item $bak; 'desktop.json restaurado' }
  foreach ($k in $keys) { if (Test-Path $k) { Remove-Item $k -Force; "quitada $k" } }
  if (Test-Path "$S\paint.pid") { $p = Get-Content "$S\paint.pid"; Stop-Process -Id $p -ErrorAction SilentlyContinue; Remove-Item "$S\paint.pid"; 'Paint cerrado' }
  return
}
if (-not (Test-Path $bak)) { Copy-Item $cfg $bak; 'copia de desktop.json hecha' }
# la posición y el tamaño son los del usuario (su desktop.json: la letra arriba y al centro de la Kamvas 13, como la usa);
# solo se cambia el bloqueo: -Mover lo quita para la toma del arrastre
$j = Get-Content $bak -Raw | ConvertFrom-Json
$locked = if ($Mover) { 'false' } else { 'true' }
[IO.File]::WriteAllText($cfg, "{`n  `"X`": $($j.X),`n  `"Y`": $($j.Y),`n  `"W`": $($j.W),`n  `"H`": $($j.H),`n  `"Locked`": $locked`n}")
foreach ($k in $keys) { if (-not (Test-Path $k)) { New-Item $k -Force | Out-Null }; Set-ItemProperty $k -Name '(default)' -Value $manifest }
"desktop.json -> Kamvas (Locked=$locked); claves de registro puestas"
