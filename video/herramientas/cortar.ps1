$ErrorActionPreference = 'Stop'
$FF = "C:\Users\sigma\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin"
$V = "C:\Users\sigma\OneDrive\Escritorio\PROYECTO PROGRAMAS\loveLyrics\video"
$cap = "$V\capturas"
if (Test-Path "$cap\2026-11-26 18-37-10.mp4") { Rename-Item "$cap\2026-11-26 18-37-10.mp4" "toma-principal.mp4" }
if (Test-Path "$cap\2026-11-26 18-35-20.mp4") { Rename-Item "$cap\2026-11-26 18-35-20.mp4" "toma-ensayo.mp4" }
if (Test-Path "$cap\2026-11-26 18-40-01.mp4") { Rename-Item "$cap\2026-11-26 18-40-01.mp4" "toma-esquina-descartada.mp4" }
$src = "$cap\toma-principal.mp4"
# escena, inicio (s en toma-principal), duración
$cortes = @(@('01', 66, 4), @('02', 107.5, 6), @('03', 75, 7), @('04', 81, 8), @('05', 69.5, 8), @('06', 59, 7.5), @('08', 79, 7.5))
foreach ($c in $cortes) {
  $o = "$V\remotion\public\capturas\escena-$($c[0]).mp4"
  & "$FF\ffmpeg.exe" -v error -y -ss $c[1] -t $c[2] -i $src -an -c:v libx264 -preset fast -crf 16 -pix_fmt yuv420p -r 30 $o
  $d = & "$FF\ffprobe.exe" -v error -show_entries stream=width,height:format=duration -of csv=p=0 $o
  "escena-$($c[0]) $($d -join ' ')"
}
