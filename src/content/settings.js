// Ajustes compartidos (content script y popup los leen de chrome.storage.sync).
globalThis.LL = globalThis.LL || {};
LL.DEFAULTS = {
  enabled: true,
  lang: 'auto',      // idioma de la interfaz: auto (el del navegador), es o en (ver i18n.js)
  fontSize: 28,      // px de la frase actual
  context: 2,        // frases visibles antes y después de la actual
  posX: 0.5,         // centro del panel, fracción del ancho de la ventana
  posY: 0.78,        // centro del panel, fracción del alto de la ventana
  color: '#ffffff',
  gradient: false,   // degradado de arriba abajo: de color a color2
  color2: '#ff6eb4',
  outline: '#000000', // contorno y halo que separan la letra del fondo
  glow: false,       // resplandor exterior de color
  glowColor: '#ff6eb4',
  glowSize: 16,      // px de difuminado del resplandor
  mode: 'desktop',   // desktop = letra transparente sobre el escritorio (si el programa está instalado); page = en la página
  pipBg: '#0d0d12',  // fondo de la ventana flotante (no puede ser transparente)
  pipW: 560,         // último tamaño de la ventana flotante
  pipH: 260
};
LL.loadSettings = async () => ({ ...LL.DEFAULTS, ...(await chrome.storage.sync.get(LL.DEFAULTS)) });
