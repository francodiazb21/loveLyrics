@echo off
rem Rehace el vídeo de presentación de loveLyrics: render de Remotion + volumen a -16 LUFS con FFmpeg.
rem Guion: remotion\src\guion.json (copiado de la tarjeta del planificador). Capturas: remotion\public\capturas.
chcp 65001 >nul
setlocal
set "FFBIN=%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin"
where ffmpeg >nul 2>nul || set "PATH=%FFBIN%;%PATH%"
cd /d "%~dp0remotion" || exit /b 1
if not exist node_modules call npm i || exit /b 1
call npx remotion render src/index.ts Video ..\salida\bruto.mp4 --concurrency=4 || exit /b 1
ffmpeg -v error -y -i ..\salida\bruto.mp4 -af loudnorm=I=-16:TP=-1.5:LRA=11 -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart ..\salida\loveLyrics-video.mp4 || exit /b 1
echo Listo: %~dp0salida\loveLyrics-video.mp4
