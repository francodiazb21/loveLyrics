@echo off
rem Efectos de sonido sintetizados (y la música, si falta) con FFmpeg (propios, sin licencias de terceros) en remotion\public\audio\:
rem   golpe.wav  bombo grave que baja de 90 a 40 Hz + chasquido (el gancho)
rem   zas.wav    ruido rosa con filtro de banda, 0,45 s (transiciones)
rem   clic.wav   tic de 2,4 kHz, 40 ms (clic en el icono)
rem   brillo.wav acorde que sube con eco (el logo)
setlocal
set "FFBIN=%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin"
where ffmpeg >nul 2>nul || set "PATH=%FFBIN%;%PATH%"
set "A=%~dp0..\remotion\public\audio"
if not exist "%A%" mkdir "%A%"
ffmpeg -v error -y -f lavfi -i "aevalsrc='0.9*sin(2*PI*(40*t+50*(1-exp(-t*18))/18))*exp(-t*5)':s=48000:d=0.9" -f lavfi -i "anoisesrc=d=0.06:c=white:a=0.6:r=48000" -filter_complex "[1]highpass=f=1500,afade=t=out:d=0.06[n];[0][n]amix=inputs=2:normalize=0,alimiter=limit=0.95" "%A%\golpe.wav" || exit /b 1
ffmpeg -v error -y -f lavfi -i "anoisesrc=d=0.45:c=pink:a=0.8:r=48000" -af "bandpass=f=1800:w=1.2,afade=t=in:d=0.25:curve=exp,afade=t=out:st=0.25:d=0.2,volume=2.2" "%A%\zas.wav" || exit /b 1
ffmpeg -v error -y -f lavfi -i "aevalsrc='0.8*sin(2*PI*2400*t)*exp(-t*160)':s=48000:d=0.04" -f lavfi -i "anoisesrc=d=0.008:c=white:a=0.5:r=48000" -filter_complex "[1]highpass=f=3000[n];[0][n]amix=inputs=2:normalize=0" "%A%\clic.wav" || exit /b 1
ffmpeg -v error -y -f lavfi -i "aevalsrc='0.35*(sin(2*PI*880*t)+0.6*sin(2*PI*1320*t)+0.4*sin(2*PI*1760*t))*(1-exp(-t*40))*exp(-t*3.5)':s=48000:d=0.9" -af "aecho=0.8:0.6:90:0.35" "%A%\brillo.wav" || exit /b 1
rem música: «Electro Cabello», Kevin MacLeod (incompetech.com), CC BY 4.0 — citarla al publicar
if not exist "%A%\musica.mp3" curl -sfL -o "%A%\musica.mp3" "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Electro%%20Cabello.mp3" || exit /b 1
echo Efectos y música en %A%
