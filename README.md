<p align="center">
  <img src="docs/logo.png" alt="loveLyrics" width="120">
</p>

<h1 align="center">loveLyrics</h1>

<p align="center">
  La letra de la canción que suena en YouTube, sincronizada y flotando con fondo transparente,<br>
  sobre la página o directamente sobre el escritorio de Windows.
</p>

<p align="center">
  <img alt="Chrome y Edge" src="https://img.shields.io/badge/Chrome%20%7C%20Edge-Manifest%20V3-ff4f9a">
  <img alt="Windows" src="https://img.shields.io/badge/escritorio-Windows%20%C2%B7%20.NET%2010-8a5cf6">
  <img alt="Licencia MIT" src="https://img.shields.io/badge/licencia-MIT-green">
</p>

<p align="center">
  <a href="https://ko-fi.com/eumaker"><img alt="ko-fi" src="https://ko-fi.com/img/githubbutton_sm.svg"></a>
</p>

<p align="center">
  <img src="docs/captura.png" alt="La letra flotando sobre el vídeo: la frase actual opaca y las demás desvanecidas" width="760">
</p>

**loveLyrics** es una extensión para Chrome y Edge que reconoce la canción que suena en **YouTube** o
**YouTube Music**, busca su letra sincronizada y la muestra encima, sin ventana ni fondo. La letra avanza con la
canción: la frase actual se ve opaca y las anteriores y siguientes se desvanecen, al estilo del antiguo MiniLyrics.

Con el **programa de escritorio** opcional (Windows) la letra sale del navegador y flota sobre el escritorio: queda
siempre encima, deja pasar los clics y se sigue viendo aunque cambies de pestaña, minimices el navegador o uses
otro programa.

> No está en la Chrome Web Store ni en la tienda de Edge: en Windows se instala con un ZIP y un doble clic, y la
> extensión se añade al navegador en modo de desarrollador ([Instalación fácil](#instalación-fácil-windows)).

## Índice
- [Qué hace](#qué-hace)
- [Instalación fácil (Windows)](#instalación-fácil-windows)
- [Instalación desde el código](#instalación)
  - [1. La extensión (Chrome o Edge)](#1-la-extensión-chrome-o-edge)
  - [2. Opcional: letra sobre el escritorio (Windows)](#2-opcional-letra-sobre-el-escritorio-windows)
  - [Actualizar y desinstalar](#actualizar-y-desinstalar)
- [Uso](#uso)
- [Cómo funciona](#cómo-funciona)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Privacidad](#privacidad)
- [Límites conocidos y problemas](#límites-conocidos-y-problemas)
- [Apoya el proyecto](#apoya-el-proyecto)
- [Licencia](#licencia)

## Qué hace
- **Detecta la canción sola** a partir del título del vídeo y del canal (o de los datos de YouTube Music), quitando
  «(Official Video)», «[HD]», «ft. …», «VEVO», «- Topic», etc.
- **Busca la letra sincronizada** en tres fuentes públicas y gratuitas (LRCLIB, NetEase y lyrics.ovh), sin cuentas ni
  claves, y elige la que mejor encaja con la duración del vídeo.
- **La muestra transparente** sobre el vídeo, también en pantalla completa. Se oculta durante los anuncios.
- **Corrección del desfase** en pasos de 0,5 s, guardada por canción.
- **Otras letras encontradas:** si la automática no es buena, eliges otra de la lista; se recuerda para ese vídeo y
  para la misma canción en otros vídeos.
- **Corregir artista/canción** a mano cuando el título del vídeo despista.
- **Personalizable:** tamaño, número de frases visibles, color (con degradado), contorno y resplandor.
- **En español y en inglés** (*also in English*): usa el idioma del navegador y se puede cambiar en el icono de la
  extensión.
- **Tres sitios donde verla:** dentro de la página, en una ventanita flotante siempre encima, o sobre el escritorio
  de Windows con el programa de escritorio.

## Instalación fácil (Windows)
1. Descarga **`loveLyrics-<versión>-instalador.exe`** de la
   [última versión](https://github.com/francodiazb21/loveLyrics/releases/latest) y ábrelo. Si Windows avisa «Windows
   protegió su PC», pulsa **Más información → Ejecutar de todas formas** (el instalador no está firmado; el código es
   este repositorio).
2. Sigue el asistente. Instala el programa de escritorio ya compilado (no hace falta .NET ni Node), copia la extensión
   a `%LOCALAPPDATA%\loveLyrics\extension`, la registra en Chrome y Edge y al pulsar **Finalizar** abre la página de
   extensiones del navegador.
3. Solo la primera vez: en esa página activa **Modo de desarrollador**, pulsa **Cargar descomprimida** y elige la
   carpeta que dice el instalador (la ruta queda copiada: pégala con Ctrl+V). El navegador no deja instalar
   extensiones de fuera de su tienda de otra forma.
4. Recarga YouTube y pon un vídeo musical.

Todo se instala solo para tu usuario, sin permisos de administrador. Para **actualizar**, ejecuta el instalador de
la versión nueva y pulsa recargar en la extensión. Para **desinstalar**: Configuración → Aplicaciones → Aplicaciones
instaladas → loveLyrics, y luego **Quitar** la extensión en el navegador.

Sin .exe: la misma versión está como **`loveLyrics-<versión>-windows.zip`**; descomprímelo y haz doble clic en
**`Instalar loveLyrics.cmd`**.

Para publicar una versión (mantenedor): sube `version` en `manifest.json`, ejecuta `tools\empaquetar.cmd` (necesita
el SDK de .NET 10 e Inno Setup 6) y luego `tools\publicar-release.cmd` (necesita `gh` con sesión iniciada).

## Instalación

Desde el código, para desarrollar o en otros sistemas (la extensión sola funciona en cualquiera).

### Requisitos
| Para | Necesitas |
|---|---|
| La extensión | Google Chrome o Microsoft Edge (cualquier sistema) |
| La letra sobre el escritorio | Windows 10/11, el [SDK de .NET 10](https://dotnet.microsoft.com/download/dotnet/10.0) y [Node.js](https://nodejs.org) |

### Descargar el código
- **Sin Git:** botón verde **Code → Download ZIP** de esta página y descomprímelo en una carpeta que no vayas a borrar
  (el navegador carga la extensión desde ahí cada vez que arranca).
- **Con Git:**
  ```sh
  git clone https://github.com/francodiazb21/loveLyrics.git
  ```

### 1. La extensión (Chrome o Edge)
1. Abre `chrome://extensions` (Chrome) o `edge://extensions` (Edge).
2. Activa **Modo de desarrollador** (arriba a la derecha en Chrome; en el panel izquierdo en Edge).
3. Pulsa **Cargar descomprimida** y elige la carpeta `loveLyrics` (la que contiene `manifest.json`).
4. Recarga las pestañas de YouTube que tuvieras abiertas.
5. Opcional: fija el icono (el corazón) en la barra con la chincheta del menú de extensiones.

Abre un vídeo musical: cuando encuentra la letra, aparece abajo al centro del vídeo.

> Si no instalas el programa de escritorio, la letra se ve dentro de la página aunque la opción «Dónde ver la
> letra» diga **Sobre el escritorio**: la extensión lo detecta y vuelve a la página sola.

### 2. Opcional: letra sobre el escritorio (Windows)
1. Instala el [SDK de .NET 10](https://dotnet.microsoft.com/download/dotnet/10.0) y [Node.js](https://nodejs.org)
   si no los tienes (`dotnet --version` y `node --version` en una terminal lo comprueban).
2. Ejecuta **`desktop\instalar.cmd`** (doble clic). Hace todo esto, solo para tu usuario y sin pedir permisos de
   administrador:
   - compila el programa y lo copia a `%LOCALAPPDATA%\loveLyrics\desktop`;
   - escribe el manifiesto de *native messaging* `com.lovelyrics.desktop.json`;
   - lo registra en Chrome y Edge con claves en `HKCU\Software\…\NativeMessagingHosts`.
3. Recarga la extensión (en `chrome://extensions`, la flecha circular) y la pestaña de YouTube.
4. En el icono de la extensión, **Dónde ver la letra** debe estar en **Sobre el escritorio** (es la opción por
   defecto).

El navegador abre el programa solo cuando suena una canción y lo cierra cuando cierras el navegador. Mientras
funciona, verás un corazón en la bandeja de Windows (junto al reloj, a veces dentro de la flecha ^).

Para probar el programa sin navegador: `%LOCALAPPDATA%\loveLyrics\desktop\LoveLyricsDesktop.exe --demo`
(`--demo --grad` enseña el degradado y el resplandor).

### Actualizar y desinstalar
- **Actualizar:** descarga la versión nueva encima (o `git pull`), pulsa recargar en la extensión y, si usas el
  programa de escritorio, vuelve a ejecutar `desktop\instalar.cmd`.
- **Desinstalar el programa de escritorio:** `desktop\desinstalar.cmd` (borra el programa y las claves del
  registro).
- **Desinstalar la extensión:** **Quitar** en `chrome://extensions` / `edge://extensions`.

## Uso

### En la página
- Pasa el ratón por la letra para ver su barra: **⠿⠿** para arrastrarla, **− / +** para corregir el desfase en pasos
  de 0,5 s (se guarda por canción) y **✕** para ocultarla.
- **Ventana flotante (⧉):** abre la letra en una ventanita aparte, siempre encima de las demás. Se sigue viendo si
  cambias de pestaña o minimizas el navegador, y se puede llevar a otra pantalla. Tiene fondo sólido (el navegador
  no permite ventanas transparentes) y se cierra con su ✕, con ⧉ o al cerrar la pestaña de YouTube.

### En el icono de la extensión
- Interruptor para activar o desactivar la extensión.
- La canción detectada y su desfase.
- **Dónde ver la letra:** en la página o sobre el escritorio.
- **Otras letras encontradas:** las letras que tienen las tres fuentes para esa canción, con la fuente, si va
  sincronizada o sin tiempos, la duración y el primer verso. Pulsa una para usarla; **Volver a la carga automática**
  quita la elección.
- **Corregir artista/canción** si la detección falló (se recuerda para ese vídeo).
- Tamaño de letra, frases alrededor de la actual, color, degradado, contorno, resplandor y recolocar el panel.
- **Idioma** (en «Apariencia»): Automático, Español o English. También cambia el del programa de escritorio.
- **Mostrar la letra de esta pestaña** (cuando hay varias pestañas de YouTube con música).

### Sobre el escritorio (Windows)
- **Mover o cambiar de pantalla:** doble clic en el corazón de la bandeja. Aparece un marco: arrástralo y cambia su
  tamaño desde la esquina. Otro doble clic lo fija. Recuerda la posición y la pantalla.
- **Corregir el desfase (clic derecho en el corazón):** arriba se ve el desfase actual, con **◀ Va tarde: adelantar
  0,5 s**, **▶ Va antes: retrasar 0,5 s** y **↺ Quitar el desfase**. El menú no se cierra al pulsarlos.
- **Ajustar la letra con el ratón…:** la letra se enmarca en rosa; arrástrala arriba o abajo hasta que quede en el
  centro la frase que suena y suelta: el desfase se calcula solo. La rueda afina en pasos de 0,1 s. Termina con Esc,
  clic derecho o volviendo a pulsar la opción.
- El mismo menú tiene **Mover y cambiar tamaño**, **Ocultar la letra**, **Volver abajo al centro** y **Salir**.
- Con el vídeo en pausa la letra se oculta y vuelve al darle a reproducir.
- **Varias pestañas:** el escritorio se queda con la primera pestaña que suena con una canción; otra pestaña no le
  quita la letra salvo que la primera se cierre, salga del vídeo o se quede sin letra, o que lo pidas desde el icono.

## Cómo funciona

```mermaid
flowchart LR
  YT["Pestaña de YouTube<br/>(content scripts)"] -- "artista, título, duración" --> BG["Service worker<br/>src/background.js"]
  BG -- "búsqueda HTTPS" --> SRC["LRCLIB · NetEase · lyrics.ovh"]
  SRC -- "letra LRC" --> BG
  BG -- "letra" --> YT
  YT -- "tiempo del vídeo, ajustes" --> BG
  BG -- "native messaging<br/>(JSON por stdin)" --> DESK["LoveLyricsDesktop.exe<br/>(C# / WPF)"]
  DESK -- "desfase corregido" --> BG
```

1. **Identificar** (`src/content/identify.js`): saca artista y canción del título del vídeo y del canal, o de los
   metadatos de reproducción en YouTube Music, limpia el ruido y prepara varias búsquedas alternativas.
2. **Buscar** (`src/background.js`): pregunta a tres fuentes públicas, todas por HTTPS y sin cuenta ni clave:
   1. [LRCLIB](https://lrclib.net), base de datos libre de letras sincronizadas (fuente principal);
   2. [NetEase Cloud Music](https://music.163.com), letras sincronizadas, si LRCLIB no da una buena;
   3. [lyrics.ovh](https://lyricsovh.docs.apiary.io), letra sin tiempos, solo si las otras no tienen nada.

   Prefiere letras sincronizadas cuya duración se parece a la del vídeo y se para en cuanto encuentra una buena. Lo
   que devuelven se trata siempre como texto (nunca como HTML), y de NetEase se quitan las líneas de créditos. Los
   resultados se guardan en caché durante la sesión; la letra elegida a mano se guarda en `chrome.storage.local` para
   el vídeo (`pick:<vídeo>`) y para la canción (`song:<artista título>`).
3. **Leer** (`src/content/lrc.js`): interpreta el formato LRC. Si la letra no tiene tiempos, la reparte a lo largo
   de la canción y el panel la marca como «aprox.».
4. **Sincronizar** (`src/content/main.js`): detecta los cambios de vídeo (YouTube es una aplicación de una sola
   página), pide la letra y mueve el panel con el tiempo del vídeo.
5. **Mostrar** (`src/content/overlay.js`): el panel vive en un Shadow DOM para que los estilos de YouTube no le
   afecten.
6. **Escritorio** (`desktop/Program.cs`): la extensión abre el programa por
   [native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging) y le manda la
   letra, los ajustes y el tiempo del vídeo (mensajes JSON con 4 bytes de longitud delante). El programa dibuja la
   letra en una ventana WPF transparente, siempre encima y que deja pasar los clics, y sigue el tiempo con su propio
   reloj entre mensaje y mensaje. Cuando corriges el desfase allí, se lo devuelve a la extensión, que lo guarda por
   canción.

La extensión lleva un **ID fijo** (campo `key` de `manifest.json`, una clave pública) para que el programa de
escritorio solo acepte conexiones de ella. Si cambias la clave (`node tools/extension-key.js --new`), vuelve a
ejecutar `desktop\instalar.cmd`.

## Estructura del repositorio
| Ruta | Qué es |
|---|---|
| `manifest.json` | Manifiesto de la extensión (Manifest V3) |
| `src/background.js` | Service worker: búsqueda de letras, caché y puente con el programa de escritorio |
| `src/content/` | Scripts de la página de YouTube: identificación, LRC, panel y sincronización |
| `_locales/` | Descripción de la extensión en cada idioma (`manifest.json`) |
| `popup/` | La ventana del icono de la extensión |
| `icons/` | Iconos de la extensión |
| `desktop/` | Programa de escritorio (C#/WPF, .NET 10) e instaladores `instalar.cmd` / `desinstalar.cmd` |
| `tools/` | `make-icons.js` (regenera los PNG y `desktop/icon.ico`), `extension-key.js` (ID de la extensión), `comprobar-i18n.js` (textos sin traducir) y `empaquetar.cmd` (crea el ZIP de la versión descargable en `dist/`) |
| `release/` | Instalador, desinstalador y LEEME que van dentro del ZIP descargable |
| `video/` | Vídeo de presentación: guion, grabación con OBS, voz y montaje con Remotion (ver [video/herramientas/LEEME.md](video/herramientas/LEEME.md)) |
| `docs/` | Imágenes de este README |

### Desarrollo
- No hay paso de compilación para la extensión: edita los archivos y pulsa recargar en `chrome://extensions`.
- Programa de escritorio: `dotnet build desktop` para compilar; `desktop\instalar.cmd` para instalar la versión
  compilada.
- Textos: el español es el original y va dentro de `LL.t('…')` (extensión) o `T("…")` (escritorio); el inglés está en
  `src/content/i18n.js` y `desktop/I18n.cs`, con el texto en español como clave. `node tools/comprobar-i18n.js` dice qué
  falta por traducir.
- Errores del programa de escritorio: `%APPDATA%\loveLyrics\error.log`.
- Versión descargable: sube `version` en `manifest.json`, ejecuta `tools\empaquetar.cmd` y adjunta
  `dist\loveLyrics-<versión>-windows.zip` a una release nueva en GitHub (etiqueta `v<versión>`).
- Errores de la extensión: en `chrome://extensions`, **Errores** o **Inspeccionar vistas: service worker**.

## Privacidad
- A lrclib.net, music.163.com y api.lyrics.ovh solo se envían el **artista y el título** que se buscan. La duración
  del vídeo se usa en el navegador para elegir la mejor letra.
- No se mandan cookies ni datos de la cuenta de YouTube o Google.
- Los ajustes, desfases y correcciones se guardan solo en tu navegador.
- El programa de escritorio no se conecta a internet: solo habla con la extensión.

## Límites conocidos y problemas
- La detección depende del título del vídeo. En recopilaciones, mezclas o títulos poco claros hay que corregir la
  canción a mano desde el icono.
- Si ninguna de las tres fuentes tiene la canción, no se muestra letra.
- NetEase y lyrics.ovh no tienen una API oficial documentada para terceros; si dejan de responder, la extensión sigue
  con las demás.
- La letra sobre el escritorio solo funciona en Windows.

| Problema | Solución |
|---|---|
| No aparece la letra | Recarga la pestaña de YouTube. Mira en el icono qué canción detectó y corrígela si hace falta. |
| La letra va adelantada o atrasada | − / + en la barra del panel, o el menú del corazón en la bandeja. |
| La letra sale en la página y no en el escritorio | Comprueba que ejecutaste `desktop\instalar.cmd` y recarga la extensión. Mira `%APPDATA%\loveLyrics\error.log`. |
| `instalar.cmd` dice que no puede calcular el ID | Falta Node.js o no está en el PATH. |
| `instalar.cmd` falla al compilar | Falta el SDK de .NET 10 (`dotnet --list-sdks`). |

## Apoya el proyecto
loveLyrics es gratis y lo seguirá siendo. Si te resulta útil y quieres invitarme a un café:

<a href="https://ko-fi.com/eumaker"><img alt="ko-fi" src="https://ko-fi.com/img/githubbutton_sm.svg"></a>

## Licencia
[MIT](LICENSE). Las letras pertenecen a sus autores; loveLyrics solo las muestra desde fuentes públicas mientras
escuchas la canción. La fuente Outfit del vídeo de presentación va con su propia licencia
([OFL](video/remotion/public/fuentes/OFL.txt)).
