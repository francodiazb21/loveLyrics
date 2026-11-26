# Guion — vídeo de presentación de loveLyrics

Copiado tal cual de la tabla de la tarjeta «Vídeo de presentación del proyecto» (`nyje7q`) del planificador Cerebro
(guion de DeepSeek, revisado por el usuario el 2026-11-26: ahora enseña la letra sobre el escritorio). 1080x1920, 30 fps,
voz `es-MX-JorgeNeural` (+5 %). Sin hijas «Concepto de referencia». Montaje: `montaje.cmd` (Remotion en `remotion\`,
volumen -16 LUFS con FFmpeg). Duración final: 56,9 s.

| # | dur | voz real | texto en pantalla | voz | anim | recurso usado |
|---|-----|----------|-------------------|-----|------|---------------|
| 1 | 3 | 3,07 s | La letra, encima de todo | La letra, flotando encima de todo. | zoom lento | `escena-01.mp4` (toma-escritorio 24,5-28,5 s): vídeo con la letra del programa de escritorio encima |
| 2 | 5 | 4,30 s | Antes: buscar la letra | Antes: abrir otra pestaña, buscar la letra y volver. | deslizar | `escena-02.mp4` (toma-principal 107,5-113,5 s): tres pestañas y búsqueda en DuckDuckGo, en blanco y negro |
| 3 | 6 | 4,66 s | Para Edge y Chrome | loveLyrics es un complemento para Edge y Chrome que se añade a tu navegador. | texto que aparece | `escena-03.mp4` (toma-principal 73,5-80,5 s): primer plano de la barra con el icono |
| 4 | 6,5 | 3,82 s | Reconoce la canción | Reconoce la canción y te muestra el título y el artista. | zoom lento | `escena-04.mp4` (toma-principal 81-89 s): ventana del icono, «Letra encontrada: Luis Fonsi – Despacito · LRCLIB» |
| 5 | 6,5 | 4,61 s | La letra, al momento | Y saca la letra al momento, sin escribir nada ni buscar en Google. | deslizar | `escena-05.mp4` (toma-escritorio 16,5-24,5 s): la letra avanzando, fondo del mismo vídeo desenfocado |
| 6 | 7 | 5,64 s | Siguen encima de todo | Minimiza el navegador o cambia de programa: las letras siguen ahí, encima de todo. | fundido | `escena-06.mp4` (toma-escritorio 30,5-39 s): navegador minimizado, Paint en blanco delante y la letra encima |
| 7 | 7 | 5,81 s | Muévela donde quieras | Arrástrala donde la necesites: a una esquina, al centro o a tu segunda pantalla. | deslizar | `escena-07.mp4` (toma-arrastre 42-50 s): el ratón arrastra la letra (modo «Mover») arriba a la izquierda, abajo a la derecha y al centro |
| 8 | 6 | 5,74 s | Reconoce · Letra · Siempre encima | Reconoce, muestra y se queda encima. Tres cosas, un complemento. | pantalla dividida | recortes de escena-03, 04 y 06 |
| 9 | 6 | 4,78 s | loveLyrics | loveLyrics: la letra de tu canción, flotando donde tú quieras. | logo animado | `logo.png` (640 px, mismo dibujo que `tools/make-icons.js`) |
| 10 | 7 | 3,34 s | Muy pronto en Edge y Chrome | loveLyrics llega muy pronto a Edge y a Chrome. | fundido | escena-06 desenfocada + logo; sin botón (no está publicado: qa de la tarjeta) |

## De dónde salen las capturas

Todas con OBS (escena «Video loveLyrics», captura del monitor Kamvas 13, 1920x1080 a 30 fps) y un Chromium limpio de
Playwright (perfil nuevo, sin datos personales) con la extensión cargada; vídeo de YouTube «Luis Fonsi - Despacito ft.
Daddy Yankee», silenciado (en el montaje solo suena la narración).
- `capturas\toma-principal.mp4`: letra en la página, ventana del icono, búsqueda en DuckDuckGo.
- `capturas\toma-escritorio.mp4`: el programa de escritorio (letra sin caja) sobre el vídeo y, con el navegador
  minimizado, sobre Paint en blanco. Para grabarlo: `%APPDATA%\loveLyrics\desktop.json` apuntado a la Kamvas (se
  restauró después) y el host de native messaging registrado también para el Chromium de pruebas (claves quitadas después).
- `capturas\toma-arrastre.mp4`: lo mismo con el programa en modo «Mover»; el ratón lo movió un script.
- `toma-ensayo.mp4`, `toma-esquina-descartada.mp4`, `toma-escritorio-ensayo.mp4`, `toma-escritorio-intro.mp4`: no se usan.

## Diferencias con el guion (anotadas)

- Escena 4: la letra sobre el escritorio no muestra título ni artista; los muestra la ventana del icono, que es lo que sale.
- Escena 7: el arrastre se graba dentro de la Kamvas (solo se graba ese monitor); la voz menciona la segunda pantalla. En
  modo «Mover» el programa enseña su marco y la ayuda «Arrastra para mover…»: es lo que se ve de verdad al moverla.
- Escena 8: «pantalla dividida en tres columnas» → tres franjas horizontales (en vertical, columnas de 360 px no se leen).
- Escena 3: solo hay toma de un navegador Chromium; «Edge» y «Chrome» van como etiquetas.
- Escena 1: el «golpe» es visual (rebote de la tarjeta), sin efecto de sonido.
- Sin música ni sonidos de clic: no hay pistas libres de derechos en el proyecto. Para añadirlas: dejarlas en
  `remotion\public\` y sumar un `<Audio volume={0.12}>` en `Video.tsx`.
