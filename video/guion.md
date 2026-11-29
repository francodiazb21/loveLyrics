# Guion — vídeo de presentación de loveLyrics (v4)

Copiado tal cual de la tabla de la tarjeta «Vídeo de presentación del proyecto» (`nyje7q`) del planificador Cerebro
(`herramientas\guion.js` → `remotion\src\guion.json`). Voz del propio Franco: **real** en las escenas a cámara (1, 4 y 8,
sus tomas de la columna «adjuntos») y **clonada** con ElevenLabs (voz «Franco», `2bdqNezuQZs1QUKDc7EK`,
`eleven_multilingual_v2`) en las demás. Las dos pasan por el mismo perfil (paso alto, compresión suave, −16 LUFS;
`herramientas\voz-franco.py`). Sin música ni efectos (regla de tono: el vídeo suena solo con voz). Montaje: `montaje.cmd`.

Salidas (`salida\`): `loveLyrics-video.mp4` (1080x1920, 64,0 s), `loveLyrics-horizontal.mp4` (1920x1080, la misma),
`loveLyrics-corto.mp4` (1080x1920: escenas 1, 5 y 10), `loveLyrics-portada.png`, `loveLyrics-portada-horizontal.png`,
`loveLyrics-video.srt` y `loveLyrics-corto.srt`.

| # | voz | s | texto en pantalla | lo que se oye | imagen |
|---|-----|---|-------------------|---------------|--------|
| 1 | real (`adjuntos/1.mp4`) | 6,99 | La letra, encima de todo | «¿Alguna vez usaste MiniLyrics, esa aplicación que se usaba con Winamp para poder ver la letra de las canciones mientras se reproducían?» | la letra (arriba, tres líneas) sobre la demo a pantalla llena; en el segundo 1 entra Franco a cámara y la letra queda como sobreimpresión abajo |
| 2 | ElevenLabs | 4,18 | MiniLyrics + Winamp | MiniLyrics lo hacía con Winamp. Hoy escucho música en YouTube y nada lo hace. | capturas de archivo del usuario (Winamp y MiniLyrics, tamaño real, B/N y desenfocadas, «antes») → la demo en color con la letra («hoy») al decir «Hoy» |
| 3 | ElevenLabs | 2,93 | No quería otra ventana | Las que hay te abren otra ventana. Yo solo quería las letras. | ventana flotante genérica dibujada en Remotion (sin marca) → trazo rojo → el marco se desvanece y quedan las tres líneas reales sobre Paint |
| 4 | real (`adjuntos/4.mp4`) | 7,41 | Así que lo hice | «Bueno, así que gracias al poder de la IA hice loveLyrics, un complemento para Edge y Chrome que hace exactamente lo que hacía MiniLyrics.» | Franco a cámara; al decir «loveLyrics», sobreimpresión del navegador con el icono y el clic real que abre la ventana; etiquetas Edge y Chrome al decirlo |
| 5 | ElevenLabs | 4,18 | Reconoce la canción | Pones una canción y te saca el título, el artista y la letra. Sin buscar nada. | ventana del complemento con «Aurora Demo – Brilla en la pantalla» subrayado + la letra sobre el vídeo con acercamiento lento |
| 6 | ElevenLabs | 3,76 | Sigue encima de todo | Minimizas el navegador, te pones a otra cosa, y las letras siguen ahí. | el navegador se minimiza y la letra sigue arriba sobre Paint · corte: el ratón en la barra de tareas, «navegador minimizado» |
| 7 | ElevenLabs | 3,20 | Muévela donde quieras | Y la puedes arrastrar a una esquina, al centro o donde quieras. | arrastre real (modo «Mover», a 1,3x) de arriba al centro y abajo, con el trazo; una sola pantalla |
| 8 | real (`adjuntos/8.mp4`) | 9,25 | 4 horas | «Solo me demoré unas 4 horas, y en la mayoría fue solo ajustando lo que no me gustaba. En plata solo me salió mi suscripción a Claude, así que básicamente no me salió nada.» | Franco a cámara (plano más cerrado: zoom 1,1-1,15); «4 horas» y «suscripción ya pagada» aparecen cuando los dice |
| 9 | ElevenLabs | 3,58 | Reconoce · Letra · Encima | Reconoce la canción, te muestra la letra y se queda encima. Eso es todo. | tres columnas escalonadas 0,15 s: icono · título y artista · letra sobre Paint |
| 10 | ElevenLabs | 4,74 | Muy pronto · @francodiazb | Muy pronto en Edge y Chrome. Soy Franco, de EU Maker. Sígueme y lo ves primero. | logo, «Franco Díaz · una herramienta de EU Maker», «Muy pronto en Edge y Chrome», «Sígueme en TikTok @francodiazb», «Apóyame en ko-fi.com/eumaker»; fondo: la letra desenfocada; fundido a negro 0,5 s |

## Diferencias con el guion (anotadas)

- **Escenas a cámara (1, 4, 8): se usó lo que se grabó**, que no es el texto de la columna «voz» (las tomas se improvisaron;
  la regla del planificador es usar el material en vez de rehacerlo). Lo dicho de verdad está en la tabla de arriba y en
  `voz-franco.py` (`DICHO`); los subtítulos lo siguen, corrigiendo lo que la transcripción oye mal («Ethicron» → «Edge y
  Chrome», «del Aya» → «de la IA», «cloud» → «Claude»). Por eso la escena 1 dura 7 s y no 4.
- `adjuntos/2.mp4` (toma a cámara de 15,8 s sobre Winamp y YouTube) no está en ninguna fila: no se usa.
- Duración de cada escena: la de la tabla, pero nunca menos que la voz + 0,4 s ni más que la voz + 2,5 s (para no dejar
  silencios largos donde la voz clonada es corta). Total 64,0 s (60 ±10 %).
- Escena 5: la letra del escritorio no muestra título ni artista; los muestra la ventana del complemento (captura real).
- Escena 10: Ko-fi añadido como línea de texto sin voz nueva (respuesta de la tarjeta «Agregar boton de apoyo»: enlace
  `ko-fi.com/eumaker`).
- «EU Maker» suena «AU Maker» en la voz clonada.

## De dónde sale cada cosa

**Imagen.** Dos tomas de OBS (escena «Video loveLyrics», monitor Kamvas 13, 1920x1080 a 30 fps, 29-11-2026) hechas por
scripts (`herramientas\nav\toma-demo.js` y `toma-arrastre.js`) con un Chromium limpio de Playwright (perfil nuevo, sin datos
del usuario) y la extensión en modo «sobre el escritorio» con **tres líneas** (`context: 1`) y la letra **en la posición
del usuario** (su `desktop.json`: arriba y al centro de la Kamvas). OBS vuelve a la escena y al lienzo que tuviera el
usuario al terminar cada toma.
- Lo que suena en el navegador es la **canción de demostración** (`demo\`): «Aurora Demo – Brilla en la pantalla», con
  letra inventada y vídeo generado con Remotion. Sin derechos de terceros. La búsqueda de letras (lrclib) la contesta el
  script con la letra de la demo.
- Cámara: tomas del usuario (`CEREBRO\Diseno\adjuntos\1.mp4`, `4.mp4`, `8.mp4`, 1080x1920), cortadas por
  `voz-franco.py` en `remotion\public\camara\` (no van a git).
- Capturas de archivo de Winamp y MiniLyrics: imágenes adjuntas por el usuario a la tarjeta (`remotion\public\archivo\`).
- Ventana genérica de la escena 3: dibujada en Remotion. Logo: `remotion\public\logo.png`.

**Sonido.** Solo voz: `remotion\public\voz\escena-NN.mp3` (reales: de las tomas; en off: de `voz-originales\`, generadas
una vez con ElevenLabs, plan de pago del usuario, ~500 créditos). Ni música ni efectos.

**Tipografía.** Outfit (`remotion\public\fuentes\Outfit.ttf`, SIL Open Font License). Paleta del logo: rosa `#e8457c` /
`#ff6eb4`, violeta `#7c3aed`, lila `#c084fc`, fondo `#12061f`.
