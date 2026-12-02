@echo off
rem Rehace el vídeo de presentación de loveLyrics y sus versiones: render de Remotion + volumen a -16 LUFS con FFmpeg.
rem   montaje.cmd            todas: vertical, horizontal, corte de 15 s, portadas y subtítulos .srt
rem   montaje.cmd Video      solo una composición (Video, Horizontal o Corto)
rem Guion: remotion\src\guion.json (herramientas\guion.js lo copia de la tarjeta; herramientas\voz.py pone la voz).
rem Clips: remotion\public\capturas (herramientas\cortar.js). Antes de renderizar se puede mirar: cd remotion ^& npx remotion studio
chcp 65001 >nul
setlocal
rem GPU para dibujar los cuadros (unas 2,4 veces mas rapido que la CPU); se cambia con el boton de ajustes del editor de montaje
set "GL=--gl=angle"
if exist "%~dp0render-ajustes.cmd" call "%~dp0render-ajustes.cmd"
set "FFBIN=%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin"
where ffmpeg >nul 2>nul || set "PATH=%FFBIN%;%PATH%"
cd /d "%~dp0remotion" || exit /b 1
if not exist node_modules call npm i || exit /b 1
if not "%~1"=="" (call :uno %1 & exit /b)
call :uno Video || exit /b 1
call :uno Horizontal || exit /b 1
call :uno Corto || exit /b 1
call npx remotion still src/index.ts Portada ..\salida\loveLyrics-portada.png %GL% || exit /b 1
call npx remotion still src/index.ts PortadaH ..\salida\loveLyrics-portada-horizontal.png %GL% || exit /b 1
node ..\herramientas\srt.js ..\salida\loveLyrics-video.srt || exit /b 1
node ..\herramientas\srt.js ..\salida\loveLyrics-corto.srt 1,5,10 0.15 || exit /b 1
echo Listo: %~dp0salida
exit /b 0

:uno
set "N=%1"
set "OUT=loveLyrics-video"
if /i "%N%"=="Horizontal" set "OUT=loveLyrics-horizontal"
if /i "%N%"=="Corto" set "OUT=loveLyrics-corto"
call npx remotion render src/index.ts %N% ..\salida\bruto-%N%.mp4 --concurrency=6 %GL% || exit /b 1
ffmpeg -v error -y -i ..\salida\bruto-%N%.mp4 -af loudnorm=I=-16:TP=-1.5:LRA=11 -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart ..\salida\%OUT%.mp4 || exit /b 1
del ..\salida\bruto-%N%.mp4
echo %OUT%.mp4
exit /b 0
