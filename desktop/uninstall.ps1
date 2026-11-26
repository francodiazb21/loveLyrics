# Quita el programa de escritorio de loveLyrics y su registro en Chrome y Edge.
$name = 'com.lovelyrics.desktop'
Get-Process LoveLyricsDesktop -ErrorAction SilentlyContinue | Stop-Process -Force
foreach ($key in @(
    "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$name",
    "HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\$name")) {
  if (Test-Path $key) { Remove-Item $key -Force }
}
$dest = Join-Path $env:LOCALAPPDATA 'loveLyrics\desktop'
if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
Write-Host "Programa de escritorio de loveLyrics desinstalado (los ajustes siguen en %APPDATA%\loveLyrics)."
