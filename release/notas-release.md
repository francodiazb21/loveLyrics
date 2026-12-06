## loveLyrics __VERSION__ — instalador para Windows

La letra de la canción que suena en **YouTube** o **YouTube Music**, sincronizada y sin fondo, flotando sobre el vídeo o directamente sobre el escritorio de Windows.

### Novedad: instalador .exe
Ya no hace falta descomprimir nada: un solo **`loveLyrics-__VERSION__-instalador.exe`** instala el programa de escritorio y la extensión para Chrome y Edge, los registra en el navegador y queda en *Aplicaciones instaladas* para desinstalarlo desde ahí.

### Instalar (Windows 10/11, Chrome o Edge)
1. Descarga **`loveLyrics-__VERSION__-instalador.exe`** (abajo, en *Assets*) y ábrelo.
   Si Windows avisa «Windows protegió su PC», pulsa *Más información → Ejecutar de todas formas*. El instalador no está firmado; el código completo está en este repositorio.
2. Sigue el asistente (Siguiente → Siguiente → Finalizar). Al terminar se abre la página de extensiones del navegador.
3. Solo la primera vez: activa **Modo de desarrollador**, pulsa **Cargar descomprimida** y pega con **Ctrl+V** la carpeta que te dejó copiada el instalador (`%LOCALAPPDATA%\loveLyrics\extension`). El navegador no deja instalar extensiones de fuera de su tienda de otra manera.
4. Recarga YouTube y pon un vídeo musical.

No hace falta instalar .NET ni nada más. Todo se instala solo para tu usuario y sin permisos de administrador.

¿Prefieres no ejecutar un .exe? **`loveLyrics-__VERSION__-windows.zip`** trae lo mismo con un instalador en PowerShell (descomprime y doble clic en `Instalar loveLyrics.cmd`).

### Actualizar y desinstalar
- **Actualizar:** ejecuta el instalador de la versión nueva (también encima de la 0.7.0 del ZIP) y pulsa recargar (↻) en loveLyrics, en la página de extensiones.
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
