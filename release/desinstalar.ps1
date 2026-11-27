# Desinstala la versión descargable de loveLyrics: programa de escritorio, copia de la extensión y registro.
# Los ajustes del programa (%APPDATA%\loveLyrics) se conservan.
param([switch]$SinPausa)  # para pruebas
$name = 'com.lovelyrics.desktop'
$base = Join-Path $env:LOCALAPPDATA 'loveLyrics'
Write-Host ""
Write-Host "  loveLyrics - desinstalación" -ForegroundColor Magenta
Write-Host ""
foreach ($key in @(
    "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$name",
    "HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\$name",
    'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\loveLyrics')) {
  if (Test-Path $key) { Remove-Item $key -Recurse -Force }
}
foreach ($dir in @('desktop', 'extension')) {
  $p = Join-Path $base $dir
  for ($i = 1; (Test-Path $p) -and $i -le 20; $i++) {
    Get-Process LoveLyricsDesktop -ErrorAction SilentlyContinue | Stop-Process -Force
    try { Remove-Item $p -Recurse -Force -ErrorAction Stop } catch { Start-Sleep -Milliseconds 300 }
  }
  if (Test-Path $p) { Write-Host "No se pudo borrar $p (cierra el navegador y vuelve a intentarlo)." -ForegroundColor Red }
}
$self = Join-Path $base 'desinstalar.ps1'
if (Test-Path $self) { Remove-Item $self -Force -ErrorAction SilentlyContinue }
if ((Test-Path $base) -and -not (Get-ChildItem $base -Force)) { Remove-Item $base -Force }

Write-Host "Programa de escritorio desinstalado." -ForegroundColor Green
Write-Host "Falta quitar la extensión del navegador: en chrome://extensions o edge://extensions, «Quitar» en loveLyrics."
Write-Host ""
if (-not $SinPausa) { Read-Host "Pulsa Intro para cerrar" | Out-Null }
