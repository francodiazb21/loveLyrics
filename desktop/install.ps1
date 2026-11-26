# Instala el programa de escritorio de loveLyrics y lo registra en Chrome y Edge (solo para este usuario).
# - Compila y copia el programa a %LOCALAPPDATA%\loveLyrics\desktop
# - Escribe el manifiesto de native messaging y las claves de registro HKCU que lo apuntan
# Requisito: SDK de .NET 10 (dotnet). Se ejecuta con instalar.cmd.
$ErrorActionPreference = 'Stop'
$name = 'com.lovelyrics.desktop'
$root = Split-Path $PSScriptRoot -Parent
$dest = Join-Path $env:LOCALAPPDATA 'loveLyrics\desktop'

# ID fijo de la extensión (sale de "key" en manifest.json)
$extId = (& node (Join-Path $root 'tools\extension-key.js')).Trim()
if ($extId -notmatch '^[a-p]{32}$') { throw "No se pudo calcular el ID de la extensión (¿está instalado Node.js?)" }

Get-Process LoveLyricsDesktop -ErrorAction SilentlyContinue | Stop-Process -Force
Write-Host "Compilando y copiando a $dest ..."
& dotnet publish (Join-Path $PSScriptRoot 'LoveLyricsDesktop.csproj') -c Release -o $dest --nologo -v q
if ($LASTEXITCODE -ne 0) { throw "Falló la compilación" }

$exe = Join-Path $dest 'LoveLyricsDesktop.exe'
$manifestPath = Join-Path $dest "$name.json"
$manifest = [ordered]@{
  name            = $name
  description     = 'loveLyrics: letra transparente sobre el escritorio'
  path            = $exe
  type            = 'stdio'
  allowed_origins = @("chrome-extension://$extId/")
} | ConvertTo-Json
# UTF-8 sin BOM (el navegador no acepta el BOM)
[IO.File]::WriteAllText($manifestPath, $manifest, (New-Object Text.UTF8Encoding $false))

foreach ($key in @(
    "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$name",
    "HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\$name")) {
  New-Item -Path $key -Force | Out-Null
  Set-Item -Path $key -Value $manifestPath
}

Write-Host ""
Write-Host "Listo. Programa: $exe"
Write-Host "ID de la extensión autorizada: $extId"
Write-Host "Recarga la extensión en el navegador y la pestaña de YouTube."
