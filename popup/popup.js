// Popup: estado de la canción detectada, desfase, corrección manual y apariencia.
const $ = (id) => document.getElementById(id);
const t = LL.t;

async function activeTabId() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id;
}

// Habla con el content script de la pestaña activa (falla si no es YouTube).
async function send(msg) {
  try {
    const id = await activeTabId();
    return id == null ? null : await chrome.tabs.sendMessage(id, msg);
  } catch {
    return null;
  }
}

// función y no constante: el idioma se sabe después de cargar los ajustes
const phaseText = (phase, approx) => ({
  idle: t('Abre un vídeo de YouTube.'),
  searching: t('Buscando letra…'),
  found: approx ? t('Letra encontrada (sin sincronizar: tiempos aproximados)') : t('Letra encontrada'),
  notfound: t('No se encontró letra'),
  error: t('Error al buscar la letra')
})[phase] || '';

const SOURCES = { lrclib: 'LRCLIB', netease: 'NetEase', ovh: 'lyrics.ovh' };
const mmss = (sec) => (sec ? `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}` : '');

function render(st) {
  if (!st || !st.onWatch) {
    $('state').textContent = st ? phaseText('idle') : t('Abre YouTube o YouTube Music (recarga la pestaña si ya estaba abierta).');
    $('match').textContent = '';
    $('offsetBox').hidden = true; $('fixBox').hidden = true; $('sourceBox').hidden = true;
    return;
  }
  $('fixBox').hidden = false;
  $('state').textContent = phaseText(st.phase, st.approx);
  const song = st.match && `${st.match.artist} – ${st.match.track} · ${SOURCES[st.match.source] || st.match.source}`;
  $('match').textContent = song
    ? (st.picked ? t('{song} (elegida a mano)', { song }) : song)
    : `${st.artist ? st.artist + ' – ' : ''}${st.track}`;
  renderCandidates(st);
  $('offsetBox').hidden = st.phase !== 'found';
  $('offset').textContent = (st.offset > 0 ? '+' : '') + st.offset.toFixed(1) + ' s';
  $('clearFix').hidden = !st.override;
  renderDesktop(st.desktop);
  if (document.activeElement !== $('artist') && document.activeElement !== $('track')) {
    $('artist').value = st.artist || '';
    $('track').value = st.track || '';
  }
}

function renderDesktop(d) {
  const mode = document.querySelector('input[name=mode]:checked')?.value;
  const el = $('desktopState');
  $('desktopRetry').hidden = !(d?.dismissed);
  $('desktopTake').hidden = !(mode === 'desktop' && d?.status === 'ok' && d.otherOwner);
  if (mode !== 'desktop' || !d) { el.textContent = ''; return; }
  if (d.status === 'ok' && d.otherOwner) el.textContent = t('El escritorio muestra la letra de otra pestaña (la primera que sonó con música). Esta pestaña no se la quita.');
  else if (d.status === 'ok') el.textContent = t('✔ Programa de escritorio conectado. Para moverlo: doble clic en el icono de loveLyrics en la bandeja de Windows.');
  else if (d.status === 'pending' || d.status === 'off') el.textContent = t('Conectando con el programa de escritorio…');
  else if (d.dismissed) el.textContent = t('Cerraste el programa de escritorio; mientras tanto la letra se ve en la página.');
  else if (/not found|no se encontr/i.test(d.error || '')) el.textContent = t('El programa de escritorio no está instalado: ejecuta desktop\\instalar.cmd (la letra se ve en la página mientras tanto).');
  else el.textContent = t('Sin conexión con el programa de escritorio: {error} (la letra se ve en la página).', { error: t(d.error || '') });
}

// Lista de letras de todas las fuentes. Solo se rehace cuando cambia (el popup se refresca cada 1,5 s).
let candSig = '';
function renderCandidates(st) {
  const box = $('sourceBox');
  box.hidden = st.phase === 'searching' || st.phase === 'idle';
  $('clearPick').hidden = !st.picked;
  const list = st.candidates;
  $('sourceState').textContent = !list
    ? t('Buscando en LRCLIB, NetEase y lyrics.ovh…')
    : list.length ? t('Pulsa una para usarla en este vídeo (se recuerda).') : t('Ninguna fuente tiene otra letra para esta canción.');
  const sig = JSON.stringify(list);
  if (sig === candSig) return;
  candSig = sig;
  const ul = $('candidates');
  ul.replaceChildren();
  for (const c of list || []) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    if (c.current) b.classList.add('current');
    const name = document.createElement('span'); name.className = 't';
    name.textContent = `${c.artist} – ${c.track}`;
    const m = document.createElement('span'); m.className = 'm';
    const src = document.createElement('span'); src.className = 'badge'; src.textContent = SOURCES[c.source] || c.source;
    const kind = document.createElement('span'); kind.className = 'badge' + (c.synced ? ' sync' : '');
    kind.textContent = c.synced ? t('sincronizada') : t('sin tiempos');
    m.append(src, kind, [mmss(c.duration), c.album].filter(Boolean).join(' · '));
    const pv = document.createElement('span'); pv.className = 'p'; pv.textContent = c.preview;
    b.append(name, m, pv);
    b.title = c.current ? t('Es la letra que se está mostrando') : t('Usar esta letra');
    b.addEventListener('click', async () => {
      $('state').textContent = t('Cargando la letra elegida…');
      render(await send({ type: 'pick', key: c.key, withCandidates: true }));
    });
    li.append(b);
    ul.append(li);
  }
}

async function refresh() { render(await send({ type: 'status', withCandidates: true })); }

// ---------- ajustes ----------
async function initSettings() {
  const s = await LL.loadSettings();
  LL.setLang(s.lang);
  LL.translatePage(document);
  document.body.dataset.ready = '';
  $('lang').value = s.lang;
  // los textos fijos ya están traducidos: para cambiar de idioma se vuelve a cargar el popup
  $('lang').addEventListener('change', async (e) => {
    await chrome.storage.sync.set({ lang: e.target.value });
    location.reload();
  });
  $('enabled').checked = s.enabled;
  $('fontSize').value = s.fontSize; $('fontSizeOut').textContent = s.fontSize;
  $('context').value = s.context; $('contextOut').textContent = s.context;
  $('color').value = s.color;
  for (const r of document.querySelectorAll('input[name=mode]')) {
    r.checked = r.value === s.mode;
    r.addEventListener('change', () => { chrome.storage.sync.set({ mode: r.value }); refresh(); });
  }
  $('desktopRetry').addEventListener('click', async () => {
    await chrome.runtime.sendMessage({ type: 'desktopRetry' });
    refresh();
  });
  $('desktopTake').addEventListener('click', async () => render(await send({ type: 'desktopTake', withCandidates: true })));
  $('pipBg').value = s.pipBg;
  $('pipBg').addEventListener('input', (e) => chrome.storage.sync.set({ pipBg: e.target.value }));

  $('enabled').addEventListener('change', (e) => chrome.storage.sync.set({ enabled: e.target.checked }));
  $('fontSize').addEventListener('input', (e) => {
    $('fontSizeOut').textContent = e.target.value;
    chrome.storage.sync.set({ fontSize: Number(e.target.value) });
  });
  $('context').addEventListener('input', (e) => {
    $('contextOut').textContent = e.target.value;
    chrome.storage.sync.set({ context: Number(e.target.value) });
  });
  $('color').addEventListener('input', (e) => chrome.storage.sync.set({ color: e.target.value }));
  $('gradient').checked = s.gradient;
  $('color2').value = s.color2;
  $('color2').disabled = !s.gradient;
  $('outline').value = s.outline;
  $('gradient').addEventListener('change', (e) => {
    $('color2').disabled = !e.target.checked;
    chrome.storage.sync.set({ gradient: e.target.checked });
  });
  $('color2').addEventListener('input', (e) => chrome.storage.sync.set({ color2: e.target.value }));
  $('outline').addEventListener('input', (e) => chrome.storage.sync.set({ outline: e.target.value }));
  $('glow').checked = s.glow;
  $('glowColor').value = s.glowColor;
  $('glowSize').value = s.glowSize; $('glowSizeOut').textContent = s.glowSize;
  $('glowColor').disabled = $('glowSize').disabled = !s.glow;
  $('glow').addEventListener('change', (e) => {
    $('glowColor').disabled = $('glowSize').disabled = !e.target.checked;
    chrome.storage.sync.set({ glow: e.target.checked });
  });
  $('glowColor').addEventListener('input', (e) => chrome.storage.sync.set({ glowColor: e.target.value }));
  $('glowSize').addEventListener('input', (e) => {
    $('glowSizeOut').textContent = e.target.value;
    chrome.storage.sync.set({ glowSize: Number(e.target.value) });
  });
  $('resetPos').addEventListener('click', () => chrome.storage.sync.set({ posX: LL.DEFAULTS.posX, posY: LL.DEFAULTS.posY }));
}

// ---------- acciones ----------
$('offMinus').addEventListener('click', async () => render(await send({ type: 'offset', delta: -0.5 })));
$('offPlus').addEventListener('click', async () => render(await send({ type: 'offset', delta: +0.5 })));
$('offReset').addEventListener('click', async () => render(await send({ type: 'resetOffset' })));
$('fix').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('state').textContent = phaseText('searching');
  render(await send({ type: 'override', artist: $('artist').value.trim(), track: $('track').value.trim() }));
});
$('clearPick').addEventListener('click', async () => {
  $('state').textContent = phaseText('searching');
  render(await send({ type: 'clearPick', withCandidates: true }));
});
$('clearFix').addEventListener('click', async () => {
  $('state').textContent = phaseText('searching');
  render(await send({ type: 'clearOverride' }));
});

// primero los ajustes: dicen el idioma y dónde se ve la letra
initSettings().then(() => {
  refresh();
  setInterval(refresh, 1500);
});
