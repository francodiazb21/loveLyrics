# Guion — vídeo de presentación de loveLyrics

Copiado tal cual de la tabla de la tarjeta «Vídeo de presentación del proyecto» (`nyje7q`) del planificador Cerebro
(guion escrito por DeepSeek). 1080x1920, 30 fps, voz `es-MX-JorgeNeural` (+5 %). Sin hijas «Concepto de referencia».
Montaje: `montaje.cmd` (Remotion en `remotion\`, volumen -16 LUFS con FFmpeg). Duración final: 56,4 s.

| # | dur | voz real | texto en pantalla | voz | anim | recurso usado |
|---|-----|----------|-------------------|-----|------|---------------|
| 1 | 3 | 2,88 s | La letra, sin salir | Mira la letra sin salir del vídeo. | zoom lento | `capturas/escena-01.mp4` (toma-principal 66-70 s): letra sobre el vídeo |
| 2 | 5 | 4,30 s | Antes: buscar la letra | Antes: abrir otra pestaña, buscar la letra y volver. | deslizar | `capturas/escena-02.mp4` (107,5-113,5 s): tres pestañas y búsqueda «letra de despacito» en DuckDuckGo, en blanco y negro |
| 3 | 6 | 4,66 s | Para Edge y Chrome | loveLyrics es un complemento para Edge y Chrome que se añade a tu navegador. | texto que aparece | `capturas/escena-03.mp4` (75-82 s): primer plano de la barra con el icono fijado |
| 4 | 7 | 6,22 s | Reconoce la canción | Cuando suena algo que te gusta, loveLyrics identifica la canción y te muestra el título y el artista. | zoom lento | `capturas/escena-04.mp4` (81-89 s): ventana del icono, «Letra encontrada: Luis Fonsi – Despacito · LRCLIB» |
| 5 | 7 | 5,23 s | La letra, al momento | Y saca la letra al momento, sin que tengas que escribir nada ni buscar en Google. | deslizar | `capturas/escena-05.mp4` (69,5-77,5 s): letra avanzando, fondo del mismo vídeo desenfocado |
| 6 | 6,5 | 5,59 s | Flotante, sobre la página | Todo en una ventana flotante encima de la página: sigues viendo el vídeo mientras lees. | fundido | `capturas/escena-06.mp4` (59-66,5 s): navegador entero con la letra sobre el vídeo y una sola pestaña |
| 7 | 6,5 | 6,46 s | Reconoce · Letra · Flotante | Reconoce, muestra y no te hace cambiar de pestaña. Tres cosas, un complemento. | pantalla dividida | recortes de escena-03, 04 y 05 |
| 8 | 6,5 | 4,56 s | Edge y Chrome | Funciona en Edge y en Chrome, y se abre desde el icono del navegador. | texto que aparece | `capturas/escena-08.mp4` (79-86,5 s): el icono abre su ventana |
| 9 | 6 | 4,58 s | loveLyrics | loveLyrics: la letra de la canción, flotando en tu navegador. | logo animado | `logo.png` (640 px, mismo dibujo que `tools/make-icons.js`) |
| 10 | 6 | 4,70 s | Añádelo a tu navegador | Añádelo a Edge o a Chrome y pruébalo con la próxima canción que te enganche. | fundido | escena-06 desenfocada + logo |

## De dónde salen las capturas

- Toma de OBS (escena «Video loveLyrics», captura del monitor Kamvas 13, 1920x1080 a 30 fps):
  `capturas\toma-principal.mp4`. La grabó un Chromium limpio de Playwright (perfil nuevo, sin datos personales) con la
  extensión cargada en modo «Dentro de la página de YouTube», tamaño 44, degradado y resplandor; vídeo de YouTube
  «Luis Fonsi - Despacito ft. Daddy Yankee», silenciado (en el montaje solo suena la narración).
- `toma-ensayo.mp4` (ensayo) y `toma-esquina-descartada.mp4` (la letra se quedó en «¡Ay!») no se usan.

## Diferencias con el guion (anotadas)

- Escena 6: el guion pide la ventana «en una esquina». La toma con el panel en la esquina salió mal y la ventana ⧉
  Flotante del navegador se abre grande y tapa el vídeo; se usa el navegador entero con la letra flotando en el centro
  del vídeo. El aro marca que hay una sola pestaña.
- Escena 7: «pantalla dividida en tres columnas» → tres franjas horizontales (en vertical, tres columnas de 360 px no se leen).
- Escenas 3 y 8: solo hay toma de un navegador Chromium; «Edge» y «Chrome» van como etiquetas (la extensión es MV3 y sirve en los dos).
- Escena 2: el aspa roja se dibuja en el último segundo y medio, con temblor.
- Escena 1: el «golpe» es visual (rebote de la tarjeta), sin efecto de sonido.
- Sin música ni sonidos de clic: no hay pistas libres de derechos en el proyecto. Para añadirlas: dejarlas en
  `remotion\public\` y sumar un `<Audio volume={0.12}>` en `Video.tsx`.
- Notas de la toma: YouTube muestra a veces una tarjeta «Listen to Luis' new single» en la esquina del vídeo; los recortes la evitan
  salvo en el plano entero de la escena 6.
