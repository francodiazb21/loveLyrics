$ErrorActionPreference = 'Stop'
$V = "C:\Users\sigma\OneDrive\Escritorio\PROYECTO PROGRAMAS\loveLyrics\video"
$FF = "C:\Users\sigma\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin"
$g = Get-Content "$V\remotion\src\guion.json" -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($e in $g.escenas) {
  $nn = '{0:D2}' -f [int]$e.escena
  $out = "$V\remotion\public\voz\escena-$nn.mp3"
  $txt = "$env:TEMP\voz-$nn.txt"
  [IO.File]::WriteAllText($txt, $e.voz, (New-Object Text.UTF8Encoding $false))
  uvx edge-tts --voice es-MX-JorgeNeural --rate=+5% -f $txt --write-media $out 2>$null | Out-Null
  $d = & "$FF\ffprobe.exe" -v error -show_entries format=duration -of csv=p=0 $out
  "{0}`t{1}`t{2}" -f $nn, $e.dur, $d
}
