// Panel flotante de letras: fondo transparente, frase actual opaca y las vecinas con fade.
// Va en un Shadow DOM para que los estilos de YouTube no le afecten.
globalThis.LL = globalThis.LL || {};

LL.Overlay = class {
  constructor({ onOffset, onClose, onMove, onPipChange, onPipSize, onError }) {
    this.onOffset = onOffset; this.onClose = onClose; this.onMove = onMove;
    this.onPipChange = onPipChange; this.onPipSize = onPipSize; this.onError = onError;
    this.pipWin = null; this.pipStyle = null;
    this.lines = []; this.els = []; this.current = -2;
    this.settings = { ...LL.DEFAULTS };

    this.host = document.createElement('lovelyrics-overlay');
    const root = this.host.attachShadow({ mode: 'closed' });
    root.innerHTML = `
<style>
  :host { all: initial; position: fixed; z-index: 2147483647; left: 50vw; top: 78vh;
    transform: translate(-50%, -50%); width: min(86vw, 960px); pointer-events: none;
    font-family: "Segoe UI", system-ui, -apple-system, Roboto, sans-serif; display: none; }
  :host([data-visible]) { display: block; }
  .bar { pointer-events: auto; display: flex; gap: 4px; align-items: center; justify-content: center;
    width: max-content; margin: 0 auto 6px; padding: 3px 6px; border-radius: 999px;
    background: rgb(0 0 0 / .55); color: #fff; font-size: 12px; opacity: .45; transition: opacity .2s; }
  .bar .pip { font-weight: 700; }
  :host(:hover) .bar, .bar:hover, .bar.dragging { opacity: 1; }
  .bar button { all: unset; cursor: pointer; padding: 2px 7px; border-radius: 999px; line-height: 18px; }
  .bar button:hover { background: rgb(255 255 255 / .2); }
  .bar .grip { cursor: grab; letter-spacing: -2px; }
  .bar.dragging .grip { cursor: grabbing; }
  .bar .off { min-width: 44px; text-align: center; font-variant-numeric: tabular-nums; opacity: .85; }
  .view { position: relative; overflow: hidden;
    -webkit-mask-image: linear-gradient(transparent, #000 22%, #000 78%, transparent);
            mask-image: linear-gradient(transparent, #000 22%, #000 78%, transparent); }
  .list { position: absolute; left: 0; right: 0; top: 0; transition: transform .45s cubic-bezier(.2,.7,.2,1); }
  .line { text-align: center; padding: .12em .4em; color: var(--ll-color, #fff); font-weight: 600;
    line-height: 1.3; opacity: .1; transform: scale(.86); transform-origin: center;
    transition: opacity .45s, transform .45s;
    text-shadow: 0 0 2px var(--ll-outline, #000), 0 0 6px color-mix(in srgb, var(--ll-outline, #000) 90%, transparent),
      0 2px 10px color-mix(in srgb, var(--ll-outline, #000) 80%, transparent),
      0 0 var(--ll-glow-size, 0px) var(--ll-glow, transparent), 0 0 calc(var(--ll-glow-size, 0px) * 2) var(--ll-glow, transparent); }
  /* degradado de arriba abajo en cada frase; con el texto recortado, text-shadow se pintaría encima: drop-shadow */
  .grad .line { background: linear-gradient(var(--ll-color, #fff), var(--ll-color2, #ff6eb4));
    -webkit-background-clip: text; background-clip: text; color: transparent; text-shadow: none;
    filter: drop-shadow(0 0 1px var(--ll-outline, #000)) drop-shadow(0 0 4px color-mix(in srgb, var(--ll-outline, #000) 80%, transparent))
      drop-shadow(0 0 calc(var(--ll-glow-size, 0px) / 2) var(--ll-glow, transparent)); }
  .line.d0 { opacity: 1; transform: scale(1); font-weight: 700; }
  .line.d1 { opacity: .45; transform: scale(.9); }
  .line.d2 { opacity: .22; transform: scale(.87); }
  .status { text-align: center; color: #fff; font-size: 14px; opacity: .8; padding: 4px;
    text-shadow: 0 0 4px #000, 0 1px 6px #000; }
  .tag { font-size: 11px; opacity: .7; }
  /* Ventana flotante (Document Picture-in-Picture): el panel ocupa toda la ventana. */
  :host([data-pip]) { position: fixed !important; inset: 0 !important; left: 0 !important; top: 0 !important;
    transform: none !important; width: auto !important; display: flex !important; flex-direction: column;
    justify-content: center; pointer-events: auto; }
  :host([data-pip]) .bar { position: absolute; top: 6px; left: 50%; transform: translateX(-50%); margin: 0; z-index: 1; }
  :host([data-pip]) .grip { display: none; }
  :host([data-pip]) .view { flex: 1; height: auto !important; }
</style>
<div class="bar" part="bar">
  <button class="grip">⠿⠿</button>
  <button class="minus">−</button>
  <span class="off">0.0 s</span>
  <button class="plus">+</button>
  <span class="tag"></span>
  <button class="pip"></button>
  <button class="close">✕</button>
</div>
<div class="view"><div class="list"></div></div>
<div class="status"></div>`;
    this.$ = (s) => root.querySelector(s);
    this.view = this.$('.view'); this.list = this.$('.list'); this.statusEl = this.$('.status');
    this.$('.minus').addEventListener('click', () => this.onOffset(-0.5));
    this.$('.plus').addEventListener('click', () => this.onOffset(+0.5));
    this.$('.close').addEventListener('click', () => { this.closePip(); this.onClose(); });
    this.$('.pip').addEventListener('click', () => this.togglePip());
    this.initDrag();
    this.applyTexts();

    this.attach();
    document.addEventListener('fullscreenchange', () => this.attach());
    window.addEventListener('resize', () => this.relayout());
  }

  // Textos de la barra en el idioma actual. Se repite en applySettings: el panel se crea antes de saber el ajuste.
  applyTexts() {
    const t = LL.t;
    this.$('.grip').title = t('Arrastrar');
    this.$('.minus').title = t('Letra antes (−0,5 s)');
    this.$('.off').title = t('Desfase de la letra');
    this.$('.plus').title = t('Letra después (+0,5 s)');
    this.$('.pip').title = t('Ventana flotante (Alt+L): siempre visible aunque cambies de pestaña o minimices, y la puedes llevar a otra pantalla');
    this.$('.pip').textContent = t('⧉ Flotante');
    this.$('.close').title = t('Ocultar loveLyrics');
    this.$('.tag').textContent = this.approx ? t('aprox.') : '';
  }

  get pip() { return !!this.pipWin; }

  // rAF de la ventana donde se ve el panel: la pestaña oculta no pinta, la ventana flotante sí.
  requestFrame(cb) { return (this.pipWin || window).requestAnimationFrame(cb); }

  closePip() { this.pipWin?.close(); }

  // Abre el panel en una ventana siempre encima (requiere un clic del usuario en la página).
  async togglePip() {
    if (this.pipWin) { this.closePip(); return; }
    const dpip = window.documentPictureInPicture;
    if (!dpip) { this.onError?.(LL.t('Tu navegador no admite ventanas flotantes (Chrome/Edge 116 o superior).')); return; }
    let win;
    try {
      win = await dpip.requestWindow({ width: this.settings.pipW, height: this.settings.pipH });
    } catch (err) {
      this.onError?.(LL.t('No se pudo abrir la ventana flotante: {error}', { error: err?.message || err }));
      return;
    }
    this.pipWin = win;
    win.document.title = 'loveLyrics';
    this.pipStyle = win.document.createElement('style');
    win.document.head.append(this.pipStyle);
    this.paintPipBg();
    this.host.setAttribute('data-pip', '');
    win.document.body.append(this.host);
    win.addEventListener('resize', () => this.relayout());
    win.addEventListener('pagehide', () => {
      this.onPipSize?.(win.innerWidth, win.innerHeight);
      this.pipWin = null; this.pipStyle = null;
      this.host.removeAttribute('data-pip');
      this.attach();
      this.onPipChange?.(false);
    }, { once: true });
    this.host.toggleAttribute('data-visible', true);
    this.relayout();
    this.onPipChange?.(true);
  }

  paintPipBg() {
    if (this.pipStyle) {
      this.pipStyle.textContent = `html, body { margin: 0; height: 100%; overflow: hidden; background: ${this.settings.pipBg}; }`;
    }
  }

  // En pantalla completa solo se ve lo que está dentro del elemento a pantalla completa.
  attach() {
    if (this.pipWin) return;
    const parent = document.fullscreenElement || document.documentElement;
    if (this.host.parentNode !== parent) parent.appendChild(this.host);
    this.relayout();
  }

  initDrag() {
    const grip = this.$('.grip'), bar = this.$('.bar');
    let start = null;
    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      grip.setPointerCapture(e.pointerId);
      start = { x: e.clientX, y: e.clientY, posX: this.settings.posX, posY: this.settings.posY };
      bar.classList.add('dragging');
    });
    grip.addEventListener('pointermove', (e) => {
      if (!start) return;
      const clamp = (v) => Math.min(0.98, Math.max(0.02, v));
      this.settings.posX = clamp(start.posX + (e.clientX - start.x) / innerWidth);
      this.settings.posY = clamp(start.posY + (e.clientY - start.y) / innerHeight);
      this.place();
    });
    const end = () => {
      if (!start) return;
      start = null; bar.classList.remove('dragging');
      this.onMove(this.settings.posX, this.settings.posY);
    };
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
  }

  place() {
    this.host.style.left = this.settings.posX * 100 + 'vw';
    this.host.style.top = this.settings.posY * 100 + 'vh';
  }

  applySettings(s) {
    this.settings = { ...this.settings, ...s };
    this.applyTexts();
    this.host.style.setProperty('--ll-color', this.settings.color);
    this.host.style.setProperty('--ll-color2', this.settings.color2);
    this.host.style.setProperty('--ll-outline', this.settings.outline);
    this.list.classList.toggle('grad', !!this.settings.gradient);
    this.host.style.setProperty('--ll-glow', this.settings.glow ? this.settings.glowColor : 'transparent');
    this.host.style.setProperty('--ll-glow-size', (this.settings.glow ? this.settings.glowSize : 0) + 'px');
    this.list.style.fontSize = this.settings.fontSize + 'px';
    this.place();
    this.paintPipBg();
    this.relayout();
  }

  // La ventana flotante siempre muestra el panel (aunque sea solo un mensaje).
  setVisible(v) { this.host.toggleAttribute('data-visible', !!v || this.pip); }

  setOffset(sec) { this.$('.off').textContent = (sec > 0 ? '+' : '') + sec.toFixed(1) + ' s'; }

  setStatus(text) { this.statusEl.textContent = text || ''; this.statusEl.style.display = text ? '' : 'none'; }

  setLines(lines, { approx = false } = {}) {
    this.lines = lines; this.current = -2; this.approx = approx;
    this.$('.tag').textContent = approx ? LL.t('aprox.') : '';
    this.list.replaceChildren(...lines.map((l) => {
      const div = document.createElement('div');
      div.className = 'line';
      div.textContent = l.text;
      return div;
    }));
    this.els = [...this.list.children];
    this.view.style.display = lines.length ? '' : 'none';
    this.relayout();
  }

  relayout() {
    const lh = this.settings.fontSize * 1.3 + this.settings.fontSize * 0.24;
    this.view.style.height = Math.round(lh * (this.settings.context * 2 + 1)) + 'px';
    const c = this.current; this.current = -2; this.show(c);
  }

  // Centra la frase idx y aplica la transparencia según la distancia.
  show(idx) {
    if (idx === this.current || !this.els.length) return;
    const prev = this.current; this.current = idx;
    const ctx = this.settings.context;
    const lo = Math.min(prev, idx) - ctx - 1, hi = Math.max(prev, idx) + ctx + 1;
    const all = prev === -2;
    this.els.forEach((el, i) => {
      if (!all && (i < lo || i > hi)) return;
      const d = Math.abs(i - idx);
      el.className = 'line' + (d <= 2 && d <= ctx ? ' d' + d : '');
    });
    // antes de la primera frase se centra un hueco por encima de ella
    const target = this.els[Math.max(0, idx)];
    const viewH = this.view.clientHeight;
    const center = idx < 0 ? target.offsetTop - target.offsetHeight / 2 : target.offsetTop + target.offsetHeight / 2;
    this.list.style.transform = `translateY(${Math.round(viewH / 2 - center)}px)`;
  }
};
