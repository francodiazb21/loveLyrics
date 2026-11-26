# loveLyrics

Extensión para Chrome y Edge (Manifest V3) que reconoce la canción que suena en **YouTube** o **YouTube Music**
y muestra su letra **flotando sobre la página, con fondo transparente**. La letra avanza con la canción: la frase
actual se ve opaca y las anteriores y siguientes se desvanecen (al estilo del antiguo MiniLyrics).

## Instalar (modo desarrollador)
1. Chrome: `chrome://extensions` · Edge: `edge://extensions`.
2. Activa **Modo de desarrollador**.
3. **Cargar descomprimida** → elige esta carpeta (`loveLyrics`, la que contiene `manifest.json`).
4. Recarga las pestañas de YouTube que ya tuvieras abiertas.

## Letra transparente sobre el escritorio (programa para Windows)
Con el programa de escritorio la letra flota directamente sobre el escritorio, **sin ventana ni fondo**. Queda
siempre encima, deja pasar los clics y sigue visible aunque cambies de pestaña, minimices el navegador o uses otro
programa. La puedes poner en cualquier monitor.

1. Requisitos: SDK de .NET 10 y Node.js.
2. Ejecuta **`desktop\instalar.cmd`**. Compila el programa y lo copia a `%LOCALAPPDATA%\loveLyrics\desktop`. Después
   lo registra en Chrome y Edge, solo para tu usuario.
3. Recarga la extensión y la pestaña de YouTube. En el icono de la extensión, «Dónde ver la letra» debe estar en
   **Sobre el escritorio** (es la opción por defecto).

El navegador abre el programa solo cuando suena una canción y lo cierra cuando cierras el navegador.
- **Mover o cambiar de pantalla:** haz doble clic en el corazón de loveLyrics en la bandeja de Windows (junto al
  reloj, a veces dentro de la flecha ^). Aparece un marco: arrástralo a donde quieras y cambia su tamaño desde la
  esquina. Vuelve a hacer doble clic para fijarlo. Se acuerda de la posición y de la pantalla.
- **Corregir el desfase desde la bandeja (clic derecho en el corazón):** arriba del menú se ve el desfase actual y
  hay **◀ Va tarde: adelantar 0,5 s**, **▶ Va antes: retrasar 0,5 s** y **↺ Quitar el desfase**. El menú no se cierra
  al pulsarlos, así que puedes darles varias veces. Se guarda por canción, igual que el − / + de la página.
- **Ajustar la letra con el ratón…** (en el mismo menú): la letra se enmarca en rosa. Agárrala, arrástrala hacia
  arriba o abajo hasta que quede en el centro la frase que está sonando y suelta: el desfase se calcula solo. La rueda
  del ratón afina en pasos de 0,1 s. Termina con Esc, clic derecho o volviendo a pulsar la opción.
- **Menú del icono (clic derecho):** desfase (arriba), Ajustar la letra con el ratón, Mover y cambiar tamaño, Ocultar
  la letra, Volver abajo al centro, Salir.
- Tamaño, color (con degradado opcional), color del contorno, resplandor exterior y número de frases se cambian desde el icono de la extensión.
- **Varias pestañas de YouTube:** el escritorio se queda con la primera pestaña que suena con una canción. Si abres
  otra pestaña con un vídeo cualquiera, no le quita la letra. Solo cambia de pestaña cuando la primera se cierra, sale
  del vídeo o se queda sin letra, o cuando en el icono de la extensión de la otra pestaña pulsas **Mostrar la letra
  de esta pestaña**.
- Si el programa no está instalado o lo cierras, la letra vuelve a verse dentro de la página.
- Desinstalar: `desktop\desinstalar.cmd`.
- Errores del programa: `%APPDATA%\loveLyrics\error.log`. Prueba sin navegador:
  `LoveLyricsDesktop.exe --demo` (`--demo --grad` para ver el degradado y el resplandor).
- La extensión lleva un ID fijo (campo `key` de `manifest.json`) para que el programa la reconozca. Si se cambia la
  clave (`node tools/extension-key.js --new`), hay que volver a ejecutar `instalar.cmd`.

## Uso
- Abre un vídeo musical. El panel aparece abajo al centro cuando encuentra la letra.
- Pasa el ratón por el panel para ver su barra: **⠿⠿** para arrastrarlo, **− / +** para corregir el desfase en pasos de
  0,5 s (se guarda por canción) y **✕** para ocultarlo.
- También funciona en pantalla completa. Durante los anuncios el panel se oculta.
- **Ventana flotante (⧉ en la barra del panel):** abre la letra en una ventanita aparte, siempre encima de las demás.
  Se sigue viendo si cambias de pestaña o minimizas el navegador, y la puedes arrastrar a otra pantalla.
  Recuerda su tamaño. Ciérrala con su ✕ o con ⧉ para devolver la letra a la página.
  - Esta ventana no puede tener el fondo transparente: tiene un fondo sólido (el color se cambia en el icono).
  - Se cierra si cierras o recargas la pestaña de YouTube.
  - Para abrirla hace falta un clic en el botón ⧉ de la página: el navegador no deja abrirla sola.
- En el **icono** de la extensión:
  - un interruptor para activar o desactivar la extensión,
  - la canción detectada y el desfase,
  - **Otras letras encontradas:** la lista de letras que tienen las tres fuentes para esa canción, con la fuente,
    si va sincronizada o sin tiempos, la duración y el primer verso. Pulsa una para usarla en ese vídeo; se recuerda.
    **Volver a la carga automática** quita la elección,
  - **corregir artista/canción** si la detección falló (se recuerda para ese vídeo),
  - tamaño de letra, cuántas frases se ven alrededor de la actual, color, degradado, contorno, resplandor, y un botón para recolocar el panel.

## Cómo funciona
- `src/content/identify.js`: saca artista y canción del título del vídeo y del canal (o de los metadatos de
  reproducción en YouTube Music). Quita «(Official Video)», «[HD]», «ft. …», «VEVO», «- Topic», etc., y prepara varias
  búsquedas alternativas.
- `src/background.js`: busca la letra en tres fuentes públicas. Todas van por HTTPS y ninguna pide cuenta ni clave:
  1. [LRCLIB](https://lrclib.net): base de datos de letras sincronizadas, libre y gratuita. Es la fuente principal.
  2. [NetEase Cloud Music](https://music.163.com): letras sincronizadas. Se usa si LRCLIB no da una buena.
  3. [lyrics.ovh](https://lyricsovh.docs.apiary.io): letra sin tiempos. Se usa solo si las otras dos no tienen nada.

  Prefiere las letras sincronizadas cuya duración se parece a la del vídeo. La carga automática se para en cuanto
  encuentra una buena. La lista del popup («Otras letras encontradas») pregunta a las tres a la vez y muestra como
  mucho 5 de LRCLIB, 4 de NetEase y 2 de lyrics.ovh, sin copias repetidas. Lo que devuelven se trata siempre como
  texto (se recorta y se quitan caracteres de control; nunca se interpreta como HTML). De NetEase se quitan las líneas
  de créditos (作词, Composer, Album…). Los resultados se guardan en caché mientras dure la sesión, y la letra elegida a
  mano se guarda entera en disco (`chrome.storage.local`): para ese vídeo (`pick:<vídeo>`) y para la canción
  (`song:<artista título>`), así otro vídeo de la misma canción (videoclip, audio, lyric video, YouTube Music) la usa
  sin volver a buscar. «Volver a la carga automática» olvida las dos.
- `src/content/lrc.js`: lee el formato LRC. Si solo hay letra sin tiempos, la reparte a lo largo de la canción y el
  panel lo marca como «aprox.».
- `src/content/overlay.js`: el panel, dentro de un Shadow DOM para que los estilos de YouTube no le afecten.
- `src/content/main.js`: detecta los cambios de vídeo (YouTube es una aplicación de una sola página), pide la letra y
  sincroniza el panel con el tiempo del vídeo.
- `popup/`: la ventana del icono.
- `tools/make-icons.js`: vuelve a crear los iconos PNG y `desktop/icon.ico` (`node tools/make-icons.js`).
- `desktop/`: el programa de escritorio (C#/WPF, .NET 10). La extensión le envía la letra, la configuración y el
  tiempo del vídeo. El programa sigue el tiempo con su propio reloj entre un mensaje y otro.

## Privacidad
A lrclib.net, music.163.com y api.lyrics.ovh solo se envían el artista y el título que se buscan (la duración del
vídeo se usa en el navegador para elegir la mejor letra). No se mandan cookies ni datos de la cuenta. Los ajustes, los
desfases y las correcciones se guardan en el navegador.

## Límites conocidos
- La detección depende del título del vídeo. En recopilaciones, mezclas o títulos poco claros hay que corregir la
  canción a mano desde el icono.
- Si ninguna de las tres fuentes tiene la canción, no se muestra letra.
- NetEase y lyrics.ovh no tienen una API oficial documentada para terceros. Si dejan de responder, la extensión sigue
  con las demás fuentes.
- La letra transparente sobre el escritorio solo funciona en Windows, con el programa de `desktop/`.
