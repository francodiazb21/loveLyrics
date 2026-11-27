# Instalador de la versión descargable de loveLyrics (solo para este usuario, sin permisos de administrador).
# Plantilla: tools\empaquetar.ps1 cambia __VERSION__ y __EXT_ID__ y la copia al ZIP.
# - Copia la extensión a %LOCALAPPDATA%\loveLyrics\extension (carpeta fija que se carga en el navegador)
# - Copia el programa de escritorio (ya compilado, no necesita .NET) a %LOCALAPPDATA%\loveLyrics\desktop
# - Lo registra en Chrome y Edge (native messaging) y en «Aplicaciones instaladas» de Windows
# - Abre la página de extensiones del navegador y deja la ruta de la carpeta en el portapapeles
param([switch]$SinNavegador, [switch]$SinPausa)  # para pruebas
$ErrorActionPreference = 'Stop'
$version = '__VERSION__'
$extId = '__EXT_ID__'
$name = 'com.lovelyrics.desktop'
$here = $PSScriptRoot
$base = Join-Path $env:LOCALAPPDATA 'loveLyrics'
$extDest = Join-Path $base 'extension'
$deskDest = Join-Path $base 'desktop'

function Copy-Retry($from, $to) {
  # el navegador vuelve a abrir el programa en cuanto lo cerramos: se reintenta hasta que la copia entra
  for ($i = 1; ; $i++) {
    Get-Process LoveLyricsDesktop -ErrorAction SilentlyContinue | Stop-Process -Force
    try { Copy-Item $from $to -Recurse -Force -ErrorAction Stop; return }
    catch { if ($i -ge 30) { throw "No se pudo copiar ($to): $_" }; Start-Sleep -Milliseconds 300 }
  }
}

try {
  Write-Host ""
  Write-Host "  loveLyrics $version - instalación" -ForegroundColor Magenta
  Write-Host ""
  if (-not (Test-Path (Join-Path $here 'extension\manifest.json'))) {
    throw "No encuentro la carpeta «extension». Descomprime el ZIP entero antes de ejecutar el instalador."
  }
  $update = Test-Path (Join-Path $extDest 'manifest.json')

  Write-Host "Copiando la extensión a $extDest ..."
  New-Item -ItemType Directory -Force $extDest | Out-Null
  Get-ChildItem $extDest -Force | Remove-Item -Recurse -Force
  Copy-Item (Join-Path $here 'extension\*') $extDest -Recurse -Force

  Write-Host "Copiando el programa de escritorio a $deskDest ..."
  New-Item -ItemType Directory -Force $deskDest | Out-Null
  Copy-Retry (Join-Path $here 'programa\*') $deskDest
  Copy-Item (Join-Path $here 'desinstalar.ps1') $base -Force
  # quita la marca «descargado de internet» para que Windows no lo bloquee al abrirlo el navegador
  Get-ChildItem $base -Recurse -File | Unblock-File

  $exe = Join-Path $deskDest 'LoveLyricsDesktop.exe'
  $manifestPath = Join-Path $deskDest "$name.json"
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

  # entrada en Configuración > Aplicaciones > Aplicaciones instaladas (para desinstalar desde ahí)
  $un = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\loveLyrics'
  New-Item -Path $un -Force | Out-Null
  $unScript = Join-Path $base 'desinstalar.ps1'
  Set-ItemProperty $un DisplayName 'loveLyrics'
  Set-ItemProperty $un DisplayVersion $version
  Set-ItemProperty $un Publisher 'loveLyrics'
  Set-ItemProperty $un DisplayIcon $exe
  Set-ItemProperty $un InstallLocation $base
  Set-ItemProperty $un URLInfoAbout 'https://github.com/francodiazb21/loveLyrics'
  Set-ItemProperty $un UninstallString "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$unScript`""
  Set-ItemProperty $un NoModify 1 -Type DWord
  Set-ItemProperty $un NoRepair 1 -Type DWord

  Set-Clipboard -Value $extDest

  Write-Host ""
  Write-Host "Programa de escritorio instalado." -ForegroundColor Green
  Write-Host ""
  if ($update) {
    Write-Host "Era una actualización. Para terminar:" -ForegroundColor Yellow
    Write-Host "  1. En la página de extensiones del navegador, pulsa la flecha circular (recargar) de loveLyrics."
    Write-Host "  2. Recarga las pestañas de YouTube."
  } else {
    Write-Host "Falta añadir la extensión al navegador (solo esta vez):" -ForegroundColor Yellow
    Write-Host "  1. En la página de extensiones que se va a abrir (si no se abre, escribe edge://extensions"
    Write-Host "     o chrome://extensions en la barra de direcciones), activa «Modo de desarrollador»"
    Write-Host "     (Chrome: arriba a la derecha. Edge: en el panel de la izquierda)."
    Write-Host "  2. Pulsa «Cargar descomprimida» y elige esta carpeta:"
    Write-Host "       $extDest" -ForegroundColor Cyan
    Write-Host "     (ya está copiada: pega la ruta con Ctrl+V en la barra de direcciones del cuadro y pulsa"
    Write-Host "     «Seleccionar carpeta»)."
    Write-Host "  3. Recarga las pestañas de YouTube y pon un vídeo musical."
  }
  Write-Host ""

  $browsers = @()
  $edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") |
    Where-Object { Test-Path $_ } | Select-Object -First 1
  $chrome = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
  if ($edge) { $browsers += , @('Edge', $edge, 'edge://extensions') }
  if ($chrome) { $browsers += , @('Chrome', $chrome, 'chrome://extensions') }
  $pick = $null
  if ($SinNavegador) { $browsers = @() ; Write-Host "(prueba: no se abre el navegador)" }
  elseif ($browsers.Count -eq 1) { $pick = $browsers[0] }
  elseif ($browsers.Count -gt 1) {
    $a = Read-Host "¿Qué navegador usas? [E] Edge / [C] Chrome (Intro = Edge)"
    $pick = if ($a -match '^\s*[cC]') { $browsers[1] } else { $browsers[0] }
  }
  if ($pick) {
    Write-Host "Abriendo $($pick[2]) en $($pick[0]) ..."
    Start-Process $pick[1] $pick[2]
  } elseif (-not $SinNavegador) {
    Write-Host "No encuentro Chrome ni Edge: abre chrome://extensions o edge://extensions a mano."
  }
} catch {
  Write-Host ""
  Write-Host "Error: $_" -ForegroundColor Red
}
Write-Host ""
if (-not $SinPausa) { Read-Host "Pulsa Intro para cerrar" | Out-Null }
