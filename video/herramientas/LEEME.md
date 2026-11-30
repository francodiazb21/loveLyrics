# Herramientas del vídeo de loveLyrics

Scripts para grabar, cortar, poner voz y montar el vídeo de presentación (receta `video-proyecto` v4 del planificador
Cerebro, tarjeta `nyje7q`). Todas las rutas son relativas a esta carpeta; nada depende de carpetas temporales.

Requisitos: Node 22+ (WebSocket integrado), FFmpeg 9 (winget `Gyan.FFmpeg`; los scripts lo buscan en la ruta de winget
si no está en el PATH), `uv` (para edge-tts), OBS con el servidor WebSocket activo, y el Chromium de Playwright instalado
en `CEREBRO\herramientas\prueba` (o la variable `PLAYWRIGHT_CORE` con la ruta de `playwright-core`).

## Orden de uso

| Paso | Orden | Qué hace |
|---|---|---|
| 1. Guion | `node guion.js` | Copia la tabla de la tarjeta (`CEREBRO\Diseno\plan.json`) a `remotion\src\guion.json`. `node diff-guion.js` enseña qué cambió. |
| 2. Voz | `uv run --with faster-whisper python voz-franco.py [escenas]` | Voz REAL del propio Franco en las diez escenas (v5), de la columna «adjuntos» de la tabla: `.mp4` = toma a cámara → `remotion\public\camara\escena-NN.mp4` (sin sonido) + `remotion\public\voz\escena-NN.mp3`; `.wav` = voz en off → solo el mp3. Recorta el aire con silencedetect (0,15 s delante, 0,1 s en la escena 1; 0,25 s detrás), mismo perfil a todas (−16 LUFS) y `vozSeg` + `palabras` (faster-whisper) en guion.json. Si cambia lo dicho en una grabación, corregir `DICHO`. Sin adjunto: respaldo con la voz clonada de `..\voz-originales\`. |
| 3. Sonido | `efectos.cmd` | Baja la música de fondo («Electro Cabello», Kevin MacLeod, CC BY 4.0) a `remotion\public\audio\musica.mp3`. `Video.tsx` la pone con ducking (tarjeta «Música de fondo»). Los efectos ya no se usan. |
| 4. Demo | `cd ..\remotion && npx remotion render src/index.ts Cancion ..\demo\cancion.mp4 --muted` y luego añadirle pista de audio en silencio (ver abajo) | Vídeo de la canción de demostración. |
| 5. Prueba | `node nav\prueba.js` | Abre la demo con la extensión (letra en la página) y dice si la reconoce. No graba. |
| 6. Ensayo | `ENSAYO=1 node nav\toma-demo.js` | Hace la toma sin grabar: OBS saca una foto en cada marca (`revision\ensayo-*.png`). |
| 7. Tomas | `node nav\toma-demo.js` y `node nav\toma-arrastre.js` | Graban con OBS → `capturas\<toma>.mp4` + `.json` (marcas y ratón). Ponen la escena «Video loveLyrics» y el lienzo 1920x1080 solo durante la toma y dejan OBS como estaba (p. ej. con la escena y el lienzo vertical de la cámara). |
| 8. Clips | `node cortar.js [clip…]` | Corta los planos por las marcas → `remotion\public\capturas\<clip>.mp4` + `.json`. |
| 9. Vista previa | `cd ..\remotion && npx remotion studio` | Ver y retocar antes de renderizar. |
| 10. Montaje | `..\montaje.cmd [Video\|Horizontal\|Corto]` | Render + volumen −16 LUFS + portadas + `.srt` en `salida\`. Lanzarlo por su ruta desde PowerShell o cmd. |
| 11. Subtítulos YouTube | `python subtitulos-youtube.py` | Frases completas en es, en, pt, fr, hi y zh-Hans → `salida\youtube\loveLyrics.<idioma>.srt`. Tiempos (`T`) copiados de `salida\loveLyrics-video.srt`: si cambia el montaje o la voz, actualizarlos. |
| 12. Revisión | `powershell -File revision.ps1 [-Mp4 salida\….mp4] [-Ids 1,5,10 -Pad 0.15]` | Dos fotogramas por escena en una hoja, medidas y volumen. Luego «🧐 Revisar vídeo» (Gemini) en la tarjeta. |

Pista en silencio para la demo (Chrome pausa en segundo plano los vídeos sin audio):
`ffmpeg -i cancion.mp4 -f lavfi -i anullsrc=r=48000:cl=stereo -shortest -c:v copy -c:a aac -b:a 32k cancion2.mp4`.

## Archivos

- `nav\comun.js` — `abrir()` lanza el Chromium limpio de Playwright (perfil en `nav\perfil\`, sin datos del usuario) con
  la extensión, maximizado en la Kamvas 13; sirve la página de `..\demo\` en `www.youtube.com/watch?v=…` con `ctx.route()`
  para que la extensión se cargue sin tocarla (ninguna petición sale a YouTube) y contesta la búsqueda de letras de lrclib
  con `demo\cancion.lrc`. `cancion()` espera a que suene. `grabar(nombre, fn)` arranca y para OBS por WebSocket, registra
  el ratón y guarda las marcas. `raton()` mueve el ratón real en coordenadas de la captura.
- `nav\obs.js` — cliente mínimo de obs-websocket 5; lee puerto y contraseña de la configuración del propio OBS.
- `nav\toma-demo.js` — toma principal: letra del programa de escritorio sobre la demo, clic real en el icono (ventana del
  complemento), pestañas buscando la letra, navegador minimizado con Paint delante, la letra que se apaga y vuelve de golpe
  (gancho) y el ratón en la barra de tareas. `ICONO=x,y` y `TAREAS=x,y` si cambian de sitio.
- `nav\toma-arrastre.js` — el programa en modo «Mover» y el ratón arrastrando la letra.
- `nav\prueba.js` — comprobación sin grabar.
- `preparar.ps1` — usa la posición y el tamaño del `%APPDATA%\loveLyrics\desktop.json` del usuario (la letra arriba y al
  centro de la Kamvas, como la usa; con copia en `desktop.json.respaldo`), solo cambia el bloqueo, y registra
  el host de native messaging para el Chromium de pruebas; `-Mover` lo deja en modo mover; `-Deshacer` restaura todo y
  cierra el Paint que abrió `paint.ps1`. Las tomas lo llaman solas, también si fallan. No cierra el LoveLyricsDesktop del
  usuario.
- `paint.ps1` — Paint en blanco maximizado en la Kamvas (el «otro programa» de la escena 6).
- `raton.ps1` — ratón real: arrastre (por defecto), `-SinPulsar` o `-Clic`. `cursor.ps1` — registra la posición y el botón.
- `cortar.js` — lista `CLIPS` (toma, marca, desplazamiento, duración). La marca `pulsa` = primer momento con el botón pulsado
  (más fiable que la marca puesta antes de lanzar el ratón, porque PowerShell tarda en arrancar).
- `guion.js`, `diff-guion.js` — tabla de la tarjeta ↔ guion.json.
- `voz-franco.py` — voz real (cámara y off) y tiempos por palabra (v5). `voz.py` — narración con edge-tts (v3; respaldo si
  ElevenLabs falla).
- `tiempos.js` — inicio y fin de cada escena con las reglas de `Video.tsx` (voz + 0,25 s, la 10 + 0,5 s; transiciones de
  9 fotogramas).
- `srt.js` — subtítulos `.srt` con los tiempos de cada palabra. `subtitulos-youtube.py` — subtítulos de YouTube en seis idiomas.
- `revision.ps1` — hoja de fotogramas, medidas y volumen.
- `logo.js` — logo de 640 px con el dibujo de `tools\make-icons.js`.
- `efectos.cmd` — efectos sintetizados y música.

Del vídeo anterior (grabado sobre YouTube, ya no se usan; se pueden borrar): `cortar.ps1`, `cortar2.ps1`, `voz.ps1`,
`vozseg.js`, `nav\01.js`, `nav\c.js`, `nav\toma.js`, `nav\toma-c.js`, `nav\toma-escritorio.js`.

## Reglas

- Capturas y grabaciones SOLO en el monitor Kamvas 13 (esquina en 4,1080 de Windows; `KAMVAS_X`/`KAMVAS_Y` si cambia).
  OBS abierto antes (`obs64.exe --minimize-to-tray`), escena «Video loveLyrics».
- Nada privado en pantalla; nada con derechos de terceros (por eso la canción de demostración).
- Restaurar siempre `desktop.json` y las claves del registro; no cerrar la copia de LoveLyricsDesktop del usuario.
- Las tomas mueven el ratón real durante ~1 minuto: no usar el ordenador mientras graban.
