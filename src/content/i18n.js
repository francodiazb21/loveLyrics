// Idioma de la interfaz (extensión: página y popup). El español es el original: LL.t('texto en español')
// devuelve el mismo texto o su traducción de LL.EN, cuya clave es el texto en español. Los valores van en
// huecos: LL.t('Sin letra para «{song}»', { song }). Sin traducción se ve el español.
// `node tools/comprobar-i18n.js` lista los textos usados que faltan en el diccionario.
// El programa de escritorio tiene su propio diccionario (desktop/I18n.cs).
globalThis.LL = globalThis.LL || {};

LL.EN = {
  // panel de la página (overlay.js, main.js)
  'Arrastrar': 'Drag',
  'Letra antes (−0,5 s)': 'Lyrics earlier (−0.5 s)',
  'Desfase de la letra': 'Lyrics offset',
  'Letra después (+0,5 s)': 'Lyrics later (+0.5 s)',
  'Ventana flotante (Alt+L): siempre visible aunque cambies de pestaña o minimices, y la puedes llevar a otra pantalla':
    'Floating window (Alt+L): stays visible when you switch tabs or minimize, and you can move it to another screen',
  '⧉ Flotante': '⧉ Float',
  'Ocultar loveLyrics': 'Hide loveLyrics',
  'aprox.': 'approx.',
  'Tu navegador no admite ventanas flotantes (Chrome/Edge 116 o superior).':
    "Your browser doesn't support floating windows (Chrome/Edge 116 or later).",
  'No se pudo abrir la ventana flotante: {error}': "Couldn't open the floating window: {error}",
  'Esperando una canción…': 'Waiting for a song…',
  'Buscando letra…': 'Searching for lyrics…',
  'loveLyrics: error al buscar la letra': 'loveLyrics: error while searching for lyrics',
  'Sin letra para «{song}»': 'No lyrics for “{song}”',

  // popup: canción y sincronía
  'Mostrar letras': 'Show lyrics',
  'Abre un vídeo de YouTube.': 'Open a YouTube video.',
  'Abre YouTube o YouTube Music (recarga la pestaña si ya estaba abierta).':
    'Open YouTube or YouTube Music (reload the tab if it was already open).',
  'Letra encontrada': 'Lyrics found',
  'Letra encontrada (sin sincronizar: tiempos aproximados)': 'Lyrics found (not synced: approximate timing)',
  'No se encontró letra': 'No lyrics found',
  'Error al buscar la letra': 'Error while searching for lyrics',
  '{song} (elegida a mano)': '{song} (picked by you)',
  'Sincronía': 'Sync',
  '−0,5 s': '−0.5 s',
  '+0,5 s': '+0.5 s',
  'La letra va tarde: adelantarla 0,5 s': 'Lyrics are late: move them 0.5 s earlier',
  'La letra va antes: retrasarla 0,5 s': 'Lyrics are early: move them 0.5 s later',
  'Quitar desfase': 'Reset offset',

  // popup: otras letras y corrección
  'Otras letras encontradas': 'Other lyrics found',
  'Buscando en LRCLIB, NetEase y lyrics.ovh…': 'Searching LRCLIB, NetEase and lyrics.ovh…',
  'Pulsa una para usarla en este vídeo (se recuerda).': 'Click one to use it for this video (it will be remembered).',
  'Ninguna fuente tiene otra letra para esta canción.': 'No source has other lyrics for this song.',
  'sincronizada': 'synced',
  'sin tiempos': 'not synced',
  'Es la letra que se está mostrando': 'These are the lyrics being shown',
  'Usar esta letra': 'Use these lyrics',
  'Cargando la letra elegida…': 'Loading the selected lyrics…',
  'Volver a la carga automática': 'Back to automatic lyrics',
  '¿No es la canción? Corrígela': 'Wrong song? Fix it',
  'Artista': 'Artist',
  'Canción': 'Song',
  'Buscar': 'Search',
  'Volver a la detección automática': 'Back to automatic detection',

  // popup: dónde ver la letra
  'Dónde ver la letra': 'Where to show the lyrics',
  'Sobre el escritorio, transparente': 'On the desktop, transparent',
  'Dentro de la página de YouTube': 'Inside the YouTube page',
  'Mostrar la letra de esta pestaña': 'Show the lyrics from this tab',
  'Volver a abrir el programa de escritorio': 'Reopen the desktop app',
  'El escritorio muestra la letra de otra pestaña (la primera que sonó con música). Esta pestaña no se la quita.':
    "The desktop is showing the lyrics from another tab (the first one that played music). This tab won't replace it.",
  '✔ Programa de escritorio conectado. Para moverlo: doble clic en el icono de loveLyrics en la bandeja de Windows.':
    '✔ Desktop app connected. To move the lyrics, double-click the loveLyrics icon in the Windows tray.',
  'Conectando con el programa de escritorio…': 'Connecting to the desktop app…',
  'Cerraste el programa de escritorio; mientras tanto la letra se ve en la página.':
    'You closed the desktop app; meanwhile the lyrics are shown on the page.',
  'El programa de escritorio no está instalado: ejecuta desktop\\instalar.cmd (la letra se ve en la página mientras tanto).':
    "The desktop app isn't installed: run desktop\\instalar.cmd (meanwhile the lyrics are shown on the page).",
  'Sin conexión con el programa de escritorio: {error} (la letra se ve en la página).':
    'Not connected to the desktop app: {error} (the lyrics are shown on the page).',
  // llegan de background.js como d.error
  'El programa de escritorio se cerró': 'The desktop app was closed',
  'Cerrado desde la bandeja': 'Closed from the tray',

  // popup: ventana flotante (la frase de ayuda está partida por las negritas)
  'Ventana flotante del navegador': 'Browser floating window',
  'Para ver la letra en otra pestaña, con el navegador minimizado o en otra pantalla: en YouTube pulsa':
    'To see the lyrics in another tab, with the browser minimized or on another screen: on YouTube, press',
  'o el botón': 'or click',
  'de la barrita que hay encima de la letra. La ventana queda siempre encima y la puedes arrastrar a cualquier monitor.':
    'on the small bar above the lyrics. The window always stays on top and you can drag it to any monitor.',
  'Fondo de la ventana': 'Window background',

  // popup: apariencia
  'Apariencia': 'Appearance',
  'Idioma': 'Language',
  'Automático': 'Automatic',
  'Tamaño': 'Size',
  'Frases alrededor': 'Lines around',
  'Color': 'Color',
  'Degradado hacia': 'Gradient to',
  'Contorno': 'Outline',
  '(oscuro para fondos claros y al revés)': '(dark for light backgrounds and vice versa)',
  'Resplandor': 'Glow',
  'Tamaño del resplandor': 'Glow size',
  'Recolocar el panel abajo al centro': 'Move the panel back to bottom center',
  'Invítame a un café en Ko-fi': 'Buy me a coffee on Ko-fi',
  '☕ Apóyame con un Ko-fi': '☕ Support me on Ko-fi',
  'Letras de': 'Lyrics from',
  'y': 'and'
};

// pref = ajuste `lang`: 'es', 'en' o 'auto' (idioma del navegador: español si es español; si no, inglés)
LL.setLang = (pref) => {
  LL.lang = pref === 'es' || pref === 'en' ? pref : (/^es\b/i.test(chrome.i18n.getUILanguage()) ? 'es' : 'en');
};
LL.setLang('auto');

LL.t = (es, vars) => {
  const s = LL.lang === 'en' && Object.hasOwn(LL.EN, es) ? LL.EN[es] : es;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s;
};

// Traduce los textos fijos de un documento: nodos de texto, title y placeholder. Se salta lo marcado con
// translate="no". Se llama una sola vez (los textos en español son las claves).
LL.translatePage = (doc) => {
  doc.documentElement.lang = LL.lang;
  const skip = (el) => !!el.closest('[translate="no"], script, style');
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode;
    const key = n.nodeValue.trim().replace(/\s+/g, ' ');
    if (key && !skip(n.parentElement)) n.nodeValue = n.nodeValue.replace(/^(\s*)[\s\S]*?(\s*)$/, (_, a, b) => a + LL.t(key) + b);
  }
  for (const attr of ['title', 'placeholder']) {
    for (const el of doc.body.querySelectorAll(`[${attr}]`)) if (!skip(el)) el.setAttribute(attr, LL.t(el.getAttribute(attr)));
  }
};
