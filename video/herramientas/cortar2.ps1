$ErrorActionPreference = 'Stop'
$FF = "C:\Users\sigma\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin"
$V = "C:\Users\sigma\OneDrive\Escritorio\PROYECTO PROGRAMAS\loveLyrics\video"
$cap = "$V\capturas"
$ren = @{ '2026-11-26 20-06-58.mp4' = 'toma-escritorio-ensayo.mp4'; '2026-11-26 20-08-55.mp4' = 'toma-escritorio-intro.mp4';
          '2026-11-26 20-10-02.mp4' = 'toma-escritorio.mp4'; '2026-11-26 20-10-53.mp4' = 'toma-arrastre.mp4' }
foreach ($k in $ren.Keys) { if (Test-Path "$cap\$k") { Rename-Item "$cap\$k" $ren[$k] } }
$P = "$cap\toma-principal.mp4"; $E = "$cap\toma-escritorio.mp4"; $A = "$cap\toma-arrastre.mp4"
# escena, toma, inicio, duración
$cortes = @(@('01', $E, 24.5, 4), @('03', $P, 73.5, 7), @('05', $E, 16.5, 8), @('06', $E, 30.5, 8.5), @('07', $A, 40.5, 9))
foreach ($c in $cortes) {
  $o = "$V\remotion\public\capturas\escena-$($c[0]).mp4"
  & "$FF\ffmpeg.exe" -v error -y -ss $c[2] -t $c[3] -i $c[1] -an -c:v libx264 -preset fast -crf 16 -pix_fmt yuv420p -r 30 $o
  $d = & "$FF\ffprobe.exe" -v error -show_entries format=duration -of csv=p=0 $o
  "escena-$($c[0]) $d"
}
# la 08 vieja (el icono abre su ventana) ya no está en el guion
if (Test-Path "$V\remotion\public\capturas\escena-08.mp4") { Remove-Item "$V\remotion\public\capturas\escena-08.mp4" }
