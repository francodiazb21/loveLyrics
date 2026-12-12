# Instalador de la versión descargable de loveLyrics (solo para este usuario, sin permisos de administrador).
# Plantilla: tools\empaquetar.ps1 cambia __VERSION__ y __EXT_ID__ y la copia al ZIP.
# - Copia la extensión a %LOCALAPPDATA%\loveLyrics\extension (carpeta fija que se carga en el navegador)
# - Copia el programa de escritorio (ya compilado, no necesita .NET) a %LOCALAPPDATA%\loveLyrics\desktop
# - Lo registra en Chrome y Edge (native messaging) y en «Aplicaciones instaladas» de Windows
# - Abre la página de extensiones del navegador y deja la ruta de la carpeta en el portapapeles
param([switch]$SinNavegador, [switch]$SinPausa, [string]$Idioma)  # para pruebas
$ErrorActionPreference = 'Stop'
# textos en español o inglés según el idioma de Windows (-Idioma es|en para probar)
if (-not $Idioma) { $Idioma = if ((Get-UICulture).TwoLetterISOLanguageName -eq 'es') { 'es' } else { 'en' } }
function L($textoEs, $textoEn) { if ($Idioma -eq 'es') { $textoEs } else { $textoEn } }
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
    catch { if ($i -ge 30) { throw (L "No se pudo copiar ($to): $_" "Couldn't copy ($to): $_") }; Start-Sleep -Milliseconds 300 }
  }
}

try {
  Write-Host ""
  Write-Host (L "  loveLyrics $version - instalación" "  loveLyrics $version - setup") -ForegroundColor Magenta
  Write-Host ""
  if (-not (Test-Path (Join-Path $here 'extension\manifest.json'))) {
    throw (L "No encuentro la carpeta «extension». Descomprime el ZIP entero antes de ejecutar el instalador." `
      "Can't find the extension folder. Extract the whole ZIP before running the installer.")
  }
  $update = Test-Path (Join-Path $extDest 'manifest.json')

  Write-Host (L "Copiando la extensión a $extDest ..." "Copying the extension to $extDest ...")
  New-Item -ItemType Directory -Force $extDest | Out-Null
  Get-ChildItem $extDest -Force | Remove-Item -Recurse -Force
  Copy-Item (Join-Path $here 'extension\*') $extDest -Recurse -Force

  Write-Host (L "Copiando el programa de escritorio a $deskDest ..." "Copying the desktop app to $deskDest ...")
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
  Write-Host (L "Programa de escritorio instalado." "Desktop app installed.") -ForegroundColor Green
  Write-Host ""
  if ($Idioma -eq 'es') {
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
  } else {
    if ($update) {
      Write-Host "This was an update. To finish:" -ForegroundColor Yellow
      Write-Host "  1. On the browser's extensions page, click the circular arrow (reload) on loveLyrics."
      Write-Host "  2. Reload your YouTube tabs."
    } else {
      Write-Host "Now add the extension to your browser (just this once):" -ForegroundColor Yellow
      Write-Host "  1. On the extensions page that is about to open (if it doesn't, type edge://extensions"
      Write-Host "     or chrome://extensions in the address bar), turn on Developer mode"
      Write-Host "     (Chrome: top right. Edge: in the left panel)."
      Write-Host "  2. Click Load unpacked and choose this folder:"
      Write-Host "       $extDest" -ForegroundColor Cyan
      Write-Host "     (already copied: paste the path with Ctrl+V in the dialog's address bar and click"
      Write-Host "     Select Folder)."
      Write-Host "  3. Reload your YouTube tabs and play a music video."
    }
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
  if ($SinNavegador) { $browsers = @() ; Write-Host (L "(prueba: no se abre el navegador)" "(test: the browser is not opened)") }
  elseif ($browsers.Count -eq 1) { $pick = $browsers[0] }
  elseif ($browsers.Count -gt 1) {
    $a = Read-Host (L "¿Qué navegador usas? [E] Edge / [C] Chrome (Intro = Edge)" "Which browser do you use? [E] Edge / [C] Chrome (Enter = Edge)")
    $pick = if ($a -match '^\s*[cC]') { $browsers[1] } else { $browsers[0] }
  }
  if ($pick) {
    Write-Host (L "Abriendo $($pick[2]) en $($pick[0]) ..." "Opening $($pick[2]) in $($pick[0]) ...")
    Start-Process $pick[1] $pick[2]
  } elseif (-not $SinNavegador) {
    Write-Host (L "No encuentro Chrome ni Edge: abre chrome://extensions o edge://extensions a mano." `
      "Chrome and Edge not found: open chrome://extensions or edge://extensions yourself.")
  }
} catch {
  Write-Host ""
  Write-Host "Error: $_" -ForegroundColor Red
}
Write-Host ""
if (-not $SinPausa) { Read-Host (L "Pulsa Intro para cerrar" "Press Enter to close") | Out-Null }
