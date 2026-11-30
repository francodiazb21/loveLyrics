# Guion — vídeo de presentación de loveLyrics (v5)

Copiado tal cual de la tabla de la tarjeta «Vídeo de presentación del proyecto» (`nyje7q`) del planificador Cerebro
(`herramientas\guion.js` → `remotion\src\guion.json`). **Voz real del propio Franco en las diez escenas**, todas del mismo
micro de pedestal USB: tomas a cámara en 1, 4 y 8 y grabaciones en off en las demás (columna «adjuntos» de la tabla,
`CEREBRO\Diseno\adjuntos\`). Sin voz clonada. Mismo perfil a todas (reducción de ruido, paso alto, compresión suave,
−16 LUFS; `herramientas\voz-franco.py`). Música de fondo con ducking, sin efectos. Montaje: `montaje.cmd`.

Salidas (`salida\`): `loveLyrics-video.mp4` (1080x1920, 54,7 s), `loveLyrics-horizontal.mp4` (1920x1080, la misma),
`loveLyrics-corto.mp4` (1080x1920: escenas 1, 5 y 10), `loveLyrics-portada.png`, `loveLyrics-portada-horizontal.png`,
`loveLyrics-video.srt` y `loveLyrics-corto.srt`.

| # | grabación | voz (s) | texto en pantalla | lo que se oye | imagen |
|---|-----------|---------|-------------------|---------------|--------|
| 1 | cámara `1.mp4` | 6,32 | La letra, encima de todo | «¿Alguna vez usaste MiniLyrics, esa aplicación que se usaba con Winamp para poder ver la letra de las canciones mientras se reproducían?» | la letra (arriba, tres líneas) a pantalla llena; la voz arranca en 0,1 s; en el segundo 1 entra Franco a cámara y la letra queda como sobreimpresión |
| 2 | off `2.wav` | 4,09 | MiniLyrics + Winamp | «MiniLyrics lo hacía con Winamp. Hoy escucho música en YouTube y nada lo hace.» | capturas de archivo (Winamp y MiniLyrics, tamaño real, B/N y desenfocadas, «antes») → la demo en color («hoy») al decir «Hoy» |
| 3 | off `3.wav` | 3,59 | No quería otra ventana | «Las que hay te abren otra ventana. Yo solo quería las letras.» | ventana genérica dibujada en Remotion (sin marca) → trazo rojo → quedan las tres líneas reales |
| 4 | cámara `4.mp4` | 7,36 | Así que lo hice | «Bueno, así que gracias al poder de la IA hice loveLyrics, un complemento para Edge y Chrome que hace exactamente lo que hacía MiniLyrics.» | Franco a cámara; al decir «loveLyrics», el navegador con el icono y el clic real; etiquetas Edge y Chrome al decirlo |
| 5 | off `5.wav` | 4,12 | Reconoce la canción | «Pones una canción y te saca el título, el artista y la letra, sin buscar nada.» | ventana del complemento con el título subrayado + la letra con acercamiento lento |
| 6 | off `6.wav` | 3,69 | Sigue encima de todo | «Puedes minimizar el navegador y ponerte a hacer otra cosa, y las letras siguen ahí.» | el navegador se minimiza y la letra sigue arriba sobre Paint · corte: «navegador minimizado» |
| 7 | off `7.wav` | 5,39 | Muévela donde quieras | «También la puedes arrastrar a una esquina, al centro, donde quieras, o pasarla a otra pantalla si es que tienes.» | arrastre real (modo «Mover», a 1,3x) de arriba al centro y abajo, con el trazo; una sola pantalla |
| 8 | cámara `8.mp4` | 8,71 | 4 horas · 0 pesos extra | «Solo me demoré unas 4 horas, y la mayoría fue solo ajustando lo que no me gustaba. En plata solo me salió mi suscripción a Claude, así que básicamente no me salió nada.» | Franco a cámara (plano más cerrado); «4 horas» y «suscripción a Claude» (literales) aparecen cuando los dice |
| 9 | off `9.1.wav` | 4,10 | Reconoce · Letra · Encima | «Reconoce la canción, te muestra la letra y se queda encima. Eso es todo.» | tres columnas escalonadas 0,15 s; la música sube 2 dB |
| 10 | off `10.wav` | 7,34 | Consíguelo en GitHub · @francodiazb · ko-fi.com/eumaker | «Ya lo puedes descargar desde mi repositorio en GitHub. Soy Franco Díaz, el EU Maker. Si te gustó, siempre puedes invitarme un café.» | logo, «Franco Díaz · una herramienta de EU Maker», «Consíguelo en GitHub», logo de GitHub + `francodiazb21/loveLyrics` (al decir «repositorio»), pie en una línea «@francodiazb · ☕ ko-fi.com/eumaker» (Ko-fi al decir «invitarme»); caja segura (nada en los 250 px de abajo ni en los 120 px de la derecha); fundido a negro 0,5 s |

## Diferencias con el guion (anotadas)

- **Se usó lo que se grabó.** Las tomas a cámara (1, 4, 8) son las improvisadas, no el texto de la columna «voz»; en off,
  la 6 y la 7 cambian algunas palabras y la 7 añade «o pasarla a otra pantalla si es que tienes» (el programa de escritorio
  sí se puede poner en otro monitor, pero el vídeo no lo enseña: ver la pregunta de la tarjeta). Lo dicho está en la tabla
  de arriba y en `voz-franco.py` (`DICHO`); los subtítulos lo siguen, corrigiendo lo que la transcripción oye mal
  («Ethicron» → «Edge y Chrome», «la ella» → «la IA», «cloud» → «Claude», «Giscub» → «GitHub», «leo maker» → «el EU Maker»).
- Escena 8: el titular es el de la columna «texto» («4 horas · 0 pesos extra»); los dos datos de abajo son extractos
  literales del audio, como pide la nota de la fila.
- Ritmo (tarjeta «Ritmo»): cada grabación se recorta por el silencio a 0,15 s de aire delante (0,1 s en la 1) y 0,25 s
  detrás; la escena dura la voz + 0,25 s (la 10, + 0,5 s); transiciones de 0,3 s. Hueco máximo sin voz entre escenas:
  ~0,35 s, tapado por la música. Total 54,7 s (60 ±10 %: 54-66).
- `adjuntos/2.mp4` (toma a cámara vieja) no está en ninguna fila: no se usa.

## De dónde sale cada cosa

**Imagen.** Dos tomas de OBS (escena «Video loveLyrics», monitor Kamvas 13, 1920x1080 a 30 fps, 29-11-2026) hechas por
scripts (`herramientas\nav\toma-demo.js` y `toma-arrastre.js`) con un Chromium limpio de Playwright (perfil nuevo, sin datos
del usuario) y la extensión en modo «sobre el escritorio» con **tres líneas** y la letra **en la posición del usuario**
(arriba y al centro). Sin audio de las capturas.
- Lo que suena en el navegador es la **canción de demostración** (`demo\`): «Aurora Demo – Brilla en la pantalla», con
  letra inventada y vídeo generado con Remotion. Sin derechos de terceros.
- Cámara: tomas del usuario (`CEREBRO\Diseno\adjuntos\1.mp4`, `4.mp4`, `8.mp4`, 1080x1920), cortadas por
  `voz-franco.py` en `remotion\public\camara\` (no van a git).
- Capturas de archivo de Winamp y MiniLyrics: imágenes adjuntas por el usuario a la tarjeta (`remotion\public\archivo\`).
- Ventana genérica de la escena 3: dibujada en Remotion. Logo: `remotion\public\logo.png`. Logo de GitHub (marca
  «Octocat», usada para enlazar al repositorio) y taza de café: dibujados en SVG en `Video.tsx`.

**Sonido.**
- Voz: `remotion\public\voz\escena-NN.mp3`, de las grabaciones del usuario (no van a git).
- Música: «Electro Cabello», Kevin MacLeod (incompetech.com), licencia **CC BY 4.0** — al publicar, poner en la
  descripción: *Music: "Electro Cabello" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0
  (https://creativecommons.org/licenses/by/4.0/)*. La baja `herramientas\efectos.cmd`. Niveles (tarjeta «Música de
  fondo»): −35 LUFS en las escenas en off, −38 en las de cámara, −33 en la 9, y −4 dB más mientras hay voz (baja en
  0,1 s, vuelve en 0,3 s); entra con fundido de 0,4 s y sale en 1 s. Sin efectos de sonido.

**Tipografía.** Outfit (`remotion\public\fuentes\Outfit.ttf`, SIL Open Font License). Paleta del logo: rosa `#e8457c` /
`#ff6eb4`, violeta `#7c3aed`, lila `#c084fc`, fondo `#12061f`.
