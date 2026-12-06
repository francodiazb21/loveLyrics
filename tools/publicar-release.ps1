# Publica en GitHub Releases la versión que dejó tools\empaquetar.cmd en dist\ (instalador .exe + ZIP).
# Crea la etiqueta v<versión> sobre main (haz commit y push antes) con las notas de release\notas-release.md.
# Requisito: GitHub CLI con sesión iniciada (gh auth login). Uso: tools\publicar-release.cmd
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$version = (Get-Content (Join-Path $root 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json).version
$dist = Join-Path $root 'dist'
$files = @("loveLyrics-$version-instalador.exe", "loveLyrics-$version-windows.zip") | ForEach-Object { Join-Path $dist $_ }
foreach ($f in $files) { if (-not (Test-Path $f)) { throw "Falta ${f}: ejecuta antes tools\empaquetar.cmd" } }

$notes = Join-Path $env:TEMP "loveLyrics-notas-$version.md"
$t = [IO.File]::ReadAllText((Join-Path $root 'release\notas-release.md'), [Text.Encoding]::UTF8).Replace('__VERSION__', $version)
[IO.File]::WriteAllText($notes, $t, (New-Object Text.UTF8Encoding $false))

Push-Location $root
try {
  # por cmd: en PowerShell 5.1 con Stop, cualquier texto de gh en stderr («release not found») corta el script
  & cmd /c "gh release view v$version >nul 2>nul"
  if ($LASTEXITCODE -eq 0) {
    Write-Host "La versión v$version ya existe: se reemplazan sus archivos."
    & gh release upload "v$version" @files --clobber
  } else {
    & gh release create "v$version" @files --target main --title "loveLyrics $version" --notes-file $notes --latest
  }
  if ($LASTEXITCODE -ne 0) { throw "Falló gh" }
} finally { Pop-Location; Remove-Item $notes -ErrorAction SilentlyContinue }
Write-Host "Publicado: https://github.com/francodiazb21/loveLyrics/releases/tag/v$version" -ForegroundColor Green
