# Desinstala la versión descargable de loveLyrics: programa de escritorio, copia de la extensión y registro.
# Los ajustes del programa (%APPDATA%\loveLyrics) se conservan.
param([switch]$SinPausa, [string]$Idioma)  # para pruebas
# textos en español o inglés según el idioma de Windows (-Idioma es|en para probar)
if (-not $Idioma) { $Idioma = if ((Get-UICulture).TwoLetterISOLanguageName -eq 'es') { 'es' } else { 'en' } }
function L($textoEs, $textoEn) { if ($Idioma -eq 'es') { $textoEs } else { $textoEn } }
$name = 'com.lovelyrics.desktop'
$base = Join-Path $env:LOCALAPPDATA 'loveLyrics'
Write-Host ""
Write-Host (L "  loveLyrics - desinstalación" "  loveLyrics - uninstall") -ForegroundColor Magenta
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
  if (Test-Path $p) { Write-Host (L "No se pudo borrar $p (cierra el navegador y vuelve a intentarlo)." "Couldn't delete $p (close the browser and try again).") -ForegroundColor Red }
}
$self = Join-Path $base 'desinstalar.ps1'
if (Test-Path $self) { Remove-Item $self -Force -ErrorAction SilentlyContinue }
if ((Test-Path $base) -and -not (Get-ChildItem $base -Force)) { Remove-Item $base -Force }

Write-Host (L "Programa de escritorio desinstalado." "Desktop app uninstalled.") -ForegroundColor Green
Write-Host (L "Falta quitar la extensión del navegador: en chrome://extensions o edge://extensions, «Quitar» en loveLyrics." `
  "The extension is still in your browser: on chrome://extensions or edge://extensions, click Remove on loveLyrics.")
Write-Host ""
if (-not $SinPausa) { Read-Host (L "Pulsa Intro para cerrar" "Press Enter to close") | Out-Null }
