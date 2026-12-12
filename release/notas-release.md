## loveLyrics __VERSION__ — instalador para Windows

*[English below](#english)*

La letra de la canción que suena en **YouTube** o **YouTube Music**, sincronizada y sin fondo, flotando sobre el vídeo o directamente sobre el escritorio de Windows.

### Novedad: también en inglés
La extensión, el programa de escritorio y el instalador están ahora en español e inglés. Se usa el idioma del navegador (y el de Windows en el instalador); para cambiarlo: icono de loveLyrics → *Apariencia* → *Idioma*.

### Instalar (Windows 10/11, Chrome o Edge)
1. Descarga **`loveLyrics-__VERSION__-instalador.exe`** (abajo, en *Assets*) y ábrelo.
   Si Windows avisa «Windows protegió su PC», pulsa *Más información → Ejecutar de todas formas*. El instalador no está firmado; el código completo está en este repositorio.
2. Sigue el asistente (Siguiente → Siguiente → Finalizar). Al terminar se abre la página de extensiones del navegador.
3. Solo la primera vez: activa **Modo de desarrollador**, pulsa **Cargar descomprimida** y pega con **Ctrl+V** la carpeta que te dejó copiada el instalador (`%LOCALAPPDATA%\loveLyrics\extension`). El navegador no deja instalar extensiones de fuera de su tienda de otra manera.
4. Recarga YouTube y pon un vídeo musical.

No hace falta instalar .NET ni nada más. Todo se instala solo para tu usuario y sin permisos de administrador.

¿Prefieres no ejecutar un .exe? **`loveLyrics-__VERSION__-windows.zip`** trae lo mismo con un instalador en PowerShell (descomprime y doble clic en `Instalar loveLyrics.cmd`).

### Actualizar y desinstalar
- **Actualizar:** ejecuta el instalador de la versión nueva (también encima de la del ZIP) y pulsa recargar (↻) en loveLyrics, en la página de extensiones.
- **Desinstalar:** *Configuración → Aplicaciones → Aplicaciones instaladas → loveLyrics → Desinstalar*. Después, **Quitar** la extensión en el navegador. Tus ajustes se conservan.

### Qué hace
- Reconoce la canción sola a partir del título del vídeo y del canal.
- Busca la letra sincronizada en LRCLIB, NetEase y lyrics.ovh, sin cuentas ni claves.
- La muestra transparente: la frase actual opaca y las demás desvanecidas.
- **Sobre el escritorio:** la letra sigue visible aunque cambies de pestaña, minimices el navegador o uses otro programa. Deja pasar los clics y se puede llevar a cualquier pantalla.
- Corrección del desfase en pasos de 0,5 s (o arrastrando la letra con el ratón), guardada por canción.
- Si la letra automática no es buena, puedes elegir otra de la lista o corregir el artista y la canción.

### Privacidad
Las fuentes de letras solo reciben el artista y el título de la canción. Los ajustes se guardan en tu equipo, y el programa de escritorio no se conecta a internet: solo habla con la extensión.

Apóyame con un Ko-fi: https://ko-fi.com/eumaker

---

<a id="english"></a>
## English

Lyrics for the song playing on **YouTube** or **YouTube Music**, synced and with no background, floating over the video or right on your Windows desktop.

### New: now in English
The extension, the desktop app and the installer are now available in Spanish and English. They follow your browser's language (the installer follows Windows); to change it: loveLyrics icon → *Appearance* → *Language*.

### Install (Windows 10/11, Chrome or Edge)
1. Download **`loveLyrics-__VERSION__-instalador.exe`** (below, under *Assets*) and open it.
   If Windows shows “Windows protected your PC”, click *More info → Run anyway*. The installer isn't signed; the full code is in this repository.
2. Follow the wizard (Next → Next → Finish). When it ends, your browser's extensions page opens.
3. First time only: turn on **Developer mode**, click **Load unpacked** and paste with **Ctrl+V** the folder the installer copied for you (`%LOCALAPPDATA%\loveLyrics\extension`). Browsers don't allow any other way to install extensions from outside their store.
4. Reload YouTube and play a music video.

You don't need .NET or anything else. Everything installs for your user only, without administrator rights.

Rather not run an .exe? **`loveLyrics-__VERSION__-windows.zip`** has the same contents with a PowerShell installer (extract it and double-click `Instalar loveLyrics.cmd`).

### Update and uninstall
- **Update:** run the new version's installer (it also works over the ZIP version) and click reload (↻) on loveLyrics, on the extensions page.
- **Uninstall:** *Settings → Apps → Installed apps → loveLyrics → Uninstall*. Then **Remove** the extension in the browser. Your settings are kept.

### What it does
- Recognizes the song by itself from the video title and the channel.
- Finds synced lyrics on LRCLIB, NetEase and lyrics.ovh, with no accounts or keys.
- Shows them transparent: the current line solid and the others faded.
- **On the desktop:** the lyrics stay visible when you switch tabs, minimize the browser or use another program. Clicks go through them and you can move them to any screen.
- Offset correction in 0.5 s steps (or by dragging the lyrics with the mouse), saved per song.
- If the automatic lyrics aren't right, pick others from the list or correct the artist and song.

### Privacy
Lyrics sources only receive the artist and title of the song. Settings are stored on your computer, and the desktop app never connects to the internet: it only talks to the extension.

Support me on Ko-fi: https://ko-fi.com/eumaker
