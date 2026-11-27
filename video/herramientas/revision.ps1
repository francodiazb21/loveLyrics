# Revisión del vídeo: dos fotogramas por escena (al 30 % y al 75 %, uno por plano) en video\revision\escena-NN-a/b.png,
# una hoja con todos (revision\<nombre>-hoja.png), el volumen (LUFS) y las medidas del mp4.
#   powershell -File revision.ps1 [-Mp4 salida\loveLyrics-video.mp4] [-Ids 1,5,10] [-Pad 0.15]
param([string]$Mp4 = '', [string]$Ids = '', [string]$Pad = '')
$ErrorActionPreference = 'Stop'
$V = Split-Path $PSScriptRoot -Parent
$FF = "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin"
if (-not (Test-Path "$FF\ffmpeg.exe")) { $FF = Split-Path (Get-Command ffmpeg).Source -Parent }
if (-not $Mp4) { $Mp4 = "$V\salida\loveLyrics-video.mp4" } elseif (-not [IO.Path]::IsPathRooted($Mp4)) { $Mp4 = "$V\$Mp4" }
$nombre = [IO.Path]::GetFileNameWithoutExtension($Mp4)
$Ids = ($Ids -replace '\s+', ',').Trim(',')   # -Ids 1,5,10 llega de PowerShell como «1 5 10»
$args2 = @("$PSScriptRoot\tiempos.js", '-', 'json'); if ($Ids) { $args2 += $Ids; if ($Pad) { $args2 += $Pad } }
$t = (& node @args2) | ConvertFrom-Json
$dir = "$V\revision\$nombre"; New-Item -ItemType Directory -Force $dir | Out-Null
Remove-Item "$dir\*.png" -ErrorAction SilentlyContinue
$i = 0
foreach ($e in $t.escenas) {
  $nn = '{0:D2}' -f [int]$e.escena
  foreach ($p in @(@('a', 0.3), @('b', 0.75))) {
    $f = $e.ini + ($e.fin - $e.ini) * $p[1]
    $s = [string]::Format([Globalization.CultureInfo]::InvariantCulture, '{0:0.000}', ($f / 30.0))
    & "$FF\ffmpeg.exe" -v error -y -ss $s -i $Mp4 -frames:v 1 "$dir\escena-$nn-$($p[0]).png"
    Copy-Item "$dir\escena-$nn-$($p[0]).png" ("$dir\_{0:D2}.png" -f $i); $i++
  }
}
$cols = if ($i -gt 8) { 5 } else { $i }
& "$FF\ffmpeg.exe" -v error -y -i "$dir\_%02d.png" -vf "scale=360:-1,tile=${cols}x$([Math]::Ceiling($i / $cols))" -frames:v 1 "$V\revision\$nombre-hoja.png"
Remove-Item "$dir\_*.png"
"hoja: $V\revision\$nombre-hoja.png"
& "$FF\ffprobe.exe" -v error -show_entries stream=codec_type,width,height,r_frame_rate:format=duration -of compact $Mp4
$ErrorActionPreference = 'Continue'   # ffmpeg escribe el informe en stderr
$l = & "$FF\ffmpeg.exe" -hide_banner -i $Mp4 -af ebur128 -f null - 2>&1 | Select-String 'I:\s+(-?[\d.]+) LUFS' | Select-Object -Last 1
"volumen: $($l.Matches[0].Groups[1].Value) LUFS"
