# Guion — vídeo de presentación de loveLyrics (v3)

Copiado tal cual de la tabla de la tarjeta «Vídeo de presentación del proyecto» (`nyje7q`) del planificador Cerebro
(`herramientas\guion.js`). Receta `video-proyecto` v4. Gancho elegido por el usuario entre 3 variantes («No está en
ninguna ventana»); cierre: seguir su TikTok. Voz `es-MX-JorgeNeural` (+5 %) con edge-tts, con el tiempo de cada palabra
para los subtítulos. Montaje: `montaje.cmd` (Remotion en `remotion\`, volumen −16 LUFS con FFmpeg).

Salidas (`salida\`): `loveLyrics-video.mp4` (1080x1920, 50,4 s), `loveLyrics-horizontal.mp4` (1920x1080, la misma),
`loveLyrics-corto.mp4` (1080x1920, 14,5 s: escenas 1, 5 y 10), `loveLyrics-portada.png` (1080x1920),
`loveLyrics-portada-horizontal.png` (1920x1080), `loveLyrics-video.srt` y `loveLyrics-corto.srt`.

| # | voz real | texto en pantalla | voz | planos (clip: cámara) |
|---|----------|-------------------|-----|-----------------------|
| 1 | 4,27 s | Esta letra no está en ninguna ventana | Esta letra no está en ninguna ventana… y sigue a la canción. | `gancho`: Paint vacío 0,6 s → la letra aparece de golpe (golpe + destello) · acercamiento a la frase del centro |
| 2 | 4,30 s | Antes: buscar la letra | Antes: abrir otra pestaña, buscar la letra y volver. | `pestanas` en blanco y negro: pestañas · detalle del cuadro de búsqueda · aspa roja |
| 3 | 4,66 s | Para Edge y Chrome | loveLyrics es un complemento para Edge y Chrome que se añade a tu navegador. | `icono`: navegador con la demo y el ratón hacia el icono · acercamiento al icono con el clic (onda + clic.wav), etiquetas Edge/Chrome |
| 4 | 3,82 s | Reconoce la canción | Reconoce la canción y te muestra el título y el artista. | `icono`: la ventana del complemento · detalle «Aurora Demo – Brilla en la pantalla · LRCLIB» subrayado |
| 5 | 4,61 s | La letra, al momento | Y saca la letra al momento, sin escribir nada ni buscar en Google. | `letra`: la demo con la letra encima · acercamiento a la frase que suena |
| 6 | 5,64 s | Siguen encima de todo | Minimiza el navegador o cambia de programa: las letras siguen ahí, encima de todo. | `minimizar`: el navegador se minimiza y la letra sigue sobre Paint · `encima`: el ratón baja al navegador de la barra de tareas, rótulo «navegador minimizado» |
| 7 | 5,81 s | Muévela donde quieras | Arrástrala donde la necesites: a una esquina, al centro o a tu segunda pantalla. | `arrastre` a 1,5x: pantalla entera con el trazo · la cámara sigue al ratón (acercamiento 1,6x) |
| 8 | 5,74 s | Reconoce · Letra · Siempre encima | Reconoce, muestra y se queda encima. Tres cosas, un complemento. | tres franjas que entran una tras otra (icono, ventana, letra sobre Paint) |
| 9 | 4,78 s | loveLyrics | loveLyrics: la letra de tu canción, flotando donde tú quieras. | logo con anillo de luz y brillo.wav; música más alta |
| 10 | 5,69 s | Muy pronto en Edge y Chrome · Sígueme en TikTok @francodiazb | Llega muy pronto a Edge y Chrome. Sígueme en TikTok para probarlo el primero. | «Muy pronto en Edge y Chrome» · tarjeta «Sígueme en TikTok @francodiazb · un enfermero maker» · fundido a negro |

## De dónde sale cada cosa

**Imagen.** Dos tomas de OBS (escena «Video loveLyrics», monitor Kamvas 13, 1920x1080 a 30 fps) hechas por scripts
(`herramientas\nav\toma-demo.js` y `toma-arrastre.js`) con un Chromium limpio de Playwright (perfil nuevo, sin datos del
usuario) y la extensión cargada en modo «sobre el escritorio». Las marcas de tiempo y el recorrido del ratón real están en
`capturas\toma-*.json`; los clips los corta `herramientas\cortar.js`.
- Lo que suena en el navegador es la **canción de demostración** (`demo\`): «Aurora Demo – Brilla en la pantalla», artista
  y letra inventados para este vídeo (`demo\cancion.lrc`), y vídeo abstracto generado con Remotion (composición
  `Cancion`). Sin derechos de terceros ni anuncios. La página se sirve en una dirección de vídeo de YouTube solo dentro del
  navegador de grabación (`ctx.route`), para que la extensión funcione sin tocarla; ninguna petición sale a YouTube, y la
  búsqueda de letras (lrclib) la contesta el script con la letra de la demo (por eso la ventana del complemento dice
  «LRCLIB»). La barra de direcciones no sale en los planos.
- Pestañas «antes»: DuckDuckGo de verdad, buscando «letra brilla en la pantalla» (en blanco y negro).
- Escena 6 y gancho: Paint en blanco maximizado en la Kamvas; la letra se apaga y vuelve (ajuste `enabled` de la
  extensión) para el gancho. Clic en el icono y arrastre con el ratón real (`raton.ps1`).
- Para grabar el programa de escritorio se apuntó `%APPDATA%\loveLyrics\desktop.json` a la Kamvas y se registró el host de
  native messaging para el Chromium de pruebas; ambos se restauraron al terminar cada toma.
- Logo: `remotion\public\logo.png` (mismo dibujo que `tools\make-icons.js`).

**Sonido.**

| Archivo | Qué es | Origen | Licencia |
|---|---|---|---|
| `audio\musica.mp3` | «Electro Cabello», Kevin MacLeod | https://incompetech.com/music/royalty-free/mp3-royaltyfree/Electro%20Cabello.mp3 | CC BY 4.0 — al publicar, citar: «Electro Cabello» Kevin MacLeod (incompetech.com), Licensed under Creative Commons: By Attribution 4.0 |
| `audio\golpe.wav` | golpe grave del gancho | sintetizado con FFmpeg (`herramientas\efectos.cmd`) | propio |
| `audio\zas.wav` | transiciones | sintetizado con FFmpeg | propio |
| `audio\clic.wav` | clic en el icono | sintetizado con FFmpeg | propio |
| `audio\brillo.wav` | aparición del logo | sintetizado con FFmpeg | propio |
| `voz\escena-NN.mp3` | narración | edge-tts, `es-MX-JorgeNeural` | voz neural de Microsoft Edge (uso gratuito) |

Música a ×0,045 (≈ −38 LUFS con la voz a −19 → 19 dB por debajo), ×0,09 en el logo; todo a −16 LUFS al final.

**Tipografía.** Outfit (`remotion\public\fuentes\Outfit.ttf`, SIL Open Font License, `OFL.txt` al lado). Paleta del
logo: rosa `#e8457c` / `#ff6eb4`, violeta `#7c3aed`, lila `#c084fc`, fondo `#12061f`.

## Diferencias con el guion (anotadas)

- La duración de cada escena la marca su voz (+0,35 s), no la columna `dur`: el ritmo pedía no alargar la voz. Total 50,4 s.
- Escena 3: solo hay un navegador Chromium; «Edge» y «Chrome» van como etiquetas.
- Escena 4: la letra sobre el escritorio no muestra título ni artista; los muestra la ventana del complemento.
- Escena 7: el arrastre se graba dentro de la Kamvas (solo se graba ese monitor); en modo «Mover» el programa enseña su
  marco oscuro y la ayuda «Arrastra para mover…», que es como se ve de verdad. Va a 1,5x para caber en la voz.
- Escena 8: tres franjas apiladas en vez de tres columnas (en vertical, columnas de 360 px no se leen).
- Corte de 15 s: escenas 1, 5 y 10 con 0,15 s de aire tras cada voz.
