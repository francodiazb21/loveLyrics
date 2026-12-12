# Crea la versión descargable para Windows: dist\loveLyrics-<versión>-instalador.exe (Inno Setup, release\loveLyrics.iss)
# y dist\loveLyrics-<versión>-windows.zip (extensión + programa autocontenido + instalador .cmd).
# Se suben a GitHub Releases con tools\publicar-release.cmd.
# Requisitos solo en esta máquina: SDK de .NET 10 e Inno Setup 6. Uso: tools\empaquetar.cmd
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$m = Get-Content (Join-Path $root 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$version = $m.version

# ID de la extensión a partir de "key" (igual que tools\extension-key.js, sin necesitar Node)
$hash = [Security.Cryptography.SHA256]::Create().ComputeHash([Convert]::FromBase64String($m.key))
$extId = -join ((-join ($hash[0..15] | ForEach-Object { $_.ToString('x2') })).ToCharArray() |
    ForEach-Object { [char](97 + [Convert]::ToInt32([string]$_, 16)) })
if ($extId -notmatch '^[a-p]{32}$') { throw "ID de extensión incorrecto: $extId" }

$dist = Join-Path $root 'dist'
$name = "loveLyrics-$version"
$out = Join-Path $dist $name
$zip = Join-Path $dist "$name-windows.zip"
if (Test-Path $out) { Remove-Item $out -Recurse -Force }
if (Test-Path $zip) { Remove-Item $zip -Force }
New-Item -ItemType Directory -Force (Join-Path $out 'extension'), (Join-Path $out 'programa') | Out-Null

Write-Host "Extensión $version (ID $extId) ..."
foreach ($p in 'manifest.json', '_locales', 'src', 'popup', 'icons', 'LICENSE') {
  Copy-Item (Join-Path $root $p) (Join-Path $out 'extension') -Recurse
}

Write-Host "Compilando el programa de escritorio (autocontenido, un solo .exe) ..."
$stage = Join-Path $env:TEMP 'loveLyrics-release'
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
& dotnet publish (Join-Path $root 'desktop\LoveLyricsDesktop.csproj') -c Release -r win-x64 --self-contained true `
  -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:EnableCompressionInSingleFile=true `
  -p:DebugType=none -o $stage --nologo -v q
if ($LASTEXITCODE -ne 0) { throw "Falló la compilación" }
# icon.ico va al lado del .exe: el programa lo lee de su carpeta para el icono de la bandeja
Copy-Item (Join-Path $stage 'LoveLyricsDesktop.exe'), (Join-Path $root 'desktop\icon.ico') (Join-Path $out 'programa')
Remove-Item $stage -Recurse -Force

# plantillas: PowerShell 5.1 necesita el BOM para leer bien las tildes
$bom = New-Object Text.UTF8Encoding $true
foreach ($f in 'instalar.ps1', 'desinstalar.ps1', 'LEEME.txt') {
  $t = [IO.File]::ReadAllText((Join-Path $root "release\$f"), [Text.Encoding]::UTF8)
  $t = $t.Replace('__VERSION__', $version).Replace('__EXT_ID__', $extId)
  [IO.File]::WriteAllText((Join-Path $out $f), $t, $bom)
}
$cmd = "@echo off`r`npowershell -NoProfile -ExecutionPolicy Bypass -File `"%~dp0{0}`"`r`n"
[IO.File]::WriteAllText((Join-Path $out 'Instalar loveLyrics.cmd'), ($cmd -f 'instalar.ps1'), [Text.Encoding]::ASCII)
[IO.File]::WriteAllText((Join-Path $out 'Desinstalar loveLyrics.cmd'), ($cmd -f 'desinstalar.ps1'), [Text.Encoding]::ASCII)

# ZIP con rutas «/» (Compress-Archive de PowerShell 5.1 las guarda con «\» y otros descompresores fallan)
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$z = [IO.Compression.ZipFile]::Open($zip, 'Create')
try {
  Get-ChildItem $out -Recurse -File | ForEach-Object {
    $entry = "$name/" + $_.FullName.Substring($out.Length + 1).Replace('\', '/')
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($z, $_.FullName, $entry, 'Optimal') | Out-Null
  }
} finally { $z.Dispose() }
$mb = [math]::Round((Get-Item $zip).Length / 1MB, 1)
Write-Host "ZIP: $zip ($mb MB)" -ForegroundColor Green

# Instalador .exe (Inno Setup 6: winget install JRSoftware.InnoSetup)
$iscc = @("$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe", "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
  "$env:ProgramFiles\Inno Setup 6\ISCC.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $iscc) { throw "Falta Inno Setup 6 para el instalador .exe (winget install JRSoftware.InnoSetup)" }
Write-Host "Creando el instalador .exe ..."
& $iscc /Q "/DVersion=$version" "/DExtId=$extId" "/DSrc=$out" "/O$dist" (Join-Path $root 'release\loveLyrics.iss')
if ($LASTEXITCODE -ne 0) { throw "Falló Inno Setup" }
$setup = Join-Path $dist "loveLyrics-$version-instalador.exe"
$mb = [math]::Round((Get-Item $setup).Length / 1MB, 1)
Write-Host ""
Write-Host "Listo: $setup ($mb MB)" -ForegroundColor Green
Write-Host "Publicar: tools\publicar-release.cmd (sube el .exe y el ZIP a GitHub Releases con gh)."
