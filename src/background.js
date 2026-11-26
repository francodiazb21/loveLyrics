// loveLyrics — service worker: busca letras en varias fuentes públicas y las cachea por sesión.
// Sin estado en variables globales para las letras: la caché vive en chrome.storage.session.
//
// Fuentes (todas por HTTPS, sin cuenta ni clave, solo se envían artista, título y duración):
//   lrclib  — https://lrclib.net            letras sincronizadas (fuente principal)
//   netease — https://music.163.com         letras sincronizadas (NetEase Cloud Music)
//   ovh     — https://api.lyrics.ovh        letras sin tiempos (último recurso)
// Lo que devuelven se trata como texto: se valida el tipo, se recorta y se quitan caracteres de control.

const CLIENT = 'loveLyrics 0.6.0 (browser extension)';
const TIMEOUT_MS = 8000;
const MAX_TEXT = 60000;

async function getJSON(url, headers = {}) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS), credentials: 'omit' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(new URL(url).host + ' HTTP ' + res.status);
  return res.json();
}

const str = (v, max = 300) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').slice(0, max).trim();
const text = (v) => str(v, MAX_TEXT) || null;
const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Candidato común a todas las fuentes. `key` es único entre fuentes; `id` se usa para recordar el desfase
// (las de LRCLIB conservan su número para no perder los desfases guardados con versiones anteriores).
function candidate(source, rawId, f) {
  const id = source === 'lrclib' ? num(rawId) : `${source}:${str(rawId, 200)}`;
  return {
    source, key: `${source}:${str(rawId, 200)}`, id,
    artist: str(f.artist), track: str(f.track), album: str(f.album),
    duration: num(f.duration), instrumental: !!f.instrumental,
    synced: text(f.synced), plain: text(f.plain)
  };
}

// ---------- LRCLIB ----------
async function lrclib(q) {
  const url = new URL('https://lrclib.net/api/search');
  if (q.artist) { url.searchParams.set('track_name', q.track); url.searchParams.set('artist_name', q.artist); }
  else url.searchParams.set('q', q.track);
  const data = await getJSON(url, { 'Lrclib-Client': CLIENT });
  return (Array.isArray(data) ? data : []).slice(0, 20).map((it) => candidate('lrclib', it.id, {
    artist: it.artistName, track: it.trackName, album: it.albumName, duration: it.duration,
    instrumental: it.instrumental, synced: it.syncedLyrics, plain: it.plainLyrics
  }));
}

// ---------- NetEase Cloud Music ----------
// La búsqueda no trae la letra: se pide aparte solo para los mejores resultados (`fetchTop`).
const NE_CREDITS = /^\s*(\[[^\]]*\]\s*)+\s*(作词|作曲|编曲|制作人|制作|监制|混音|母带|和声|吉他|贝斯|鼓|弦乐|录音|出品|发行|歌手|专辑|OP|SP|词|曲|Artist|Album|Title|Song|Singer|Written|By|Lyric(s|ist)?|Compos(er|ed)|Arrange(r|d)|Produc(er|ed))\s*[:：]/i;

async function neteaseLyric(songId) {
  const data = await getJSON(`https://music.163.com/api/song/lyric?id=${encodeURIComponent(songId)}&lv=1`);
  const lrc = typeof data?.lrc?.lyric === 'string' ? data.lrc.lyric : '';
  if (!lrc || data?.nolyric || data?.uncollected) return { synced: null, instrumental: !!data?.nolyric };
  const lines = lrc.split(/\r?\n/).filter((l) => !NE_CREDITS.test(l));
  const body = lines.join('\n');
  const hasTimes = /\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\]\s*\S/.test(body);
  if (/纯音乐，请欣赏/.test(body)) return { synced: null, instrumental: true };
  return hasTimes
    ? { synced: body }
    : { plain: body.replace(/\[[^\]]*\]/g, '') };
}

async function netease(q, duration, fetchTop) {
  const url = new URL('https://music.163.com/api/search/get');
  url.searchParams.set('s', q.artist ? `${q.artist} ${q.track}` : q.track);
  url.searchParams.set('type', '1');
  url.searchParams.set('limit', '10');
  const data = await getJSON(url);
  const songs = Array.isArray(data?.result?.songs) ? data.result.songs : [];
  const metas = songs.map((s) => ({
    id: num(s.id),
    artist: (Array.isArray(s.artists) ? s.artists : []).map((a) => str(a?.name)).filter(Boolean).join(', '),
    track: str(s.name), album: str(s.album?.name), duration: num(s.duration) / 1000
  })).filter((m) => m.id);
  // solo se descarga la letra de los que mejor encajan
  metas.sort((a, b) => score({ ...a, synced: 'x' }, q, duration) - score({ ...b, synced: 'x' }, q, duration));
  const out = [];
  for (const m of metas.slice(0, fetchTop)) {
    try {
      const ly = await neteaseLyric(m.id);
      if (ly.synced || ly.plain || ly.instrumental) out.push(candidate('netease', m.id, { ...m, ...ly }));
    } catch (err) { console.warn('[loveLyrics] netease', err); }
  }
  return out;
}

// ---------- lyrics.ovh ----------
// Pide artista y título exactos; si no se conoce el artista, lo toma de su buscador (/suggest).
async function ovh(q) {
  let artist = q.artist, track = q.track, duration = 0;
  if (!artist) {
    const s = await getJSON(`https://api.lyrics.ovh/suggest/${encodeURIComponent(q.track)}`);
    const top = Array.isArray(s?.data) ? s.data[0] : null;
    if (!top) return [];
    artist = str(top.artist?.name); track = str(top.title); duration = num(top.duration);
    if (!artist || !track) return [];
  }
  const data = await getJSON(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(track)}`);
  let plain = typeof data?.lyrics === 'string' ? data.lyrics : '';
  plain = plain.replace(/^Paroles de la chanson[^\n]*\n/i, '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!plain) return [];
  return [candidate('ovh', `${artist}|${track}`, { artist, track, duration, plain })];
}

// ---------- puntuación (menos = mejor) ----------
function score(item, query, duration) {
  let s = 0;
  if (!item.synced) s += item.plain ? 400 : 2000;
  if (item.instrumental) s += 1500;
  if (duration && item.duration) {
    const diff = Math.abs(item.duration - duration);
    s += diff * 4 + (diff > 15 ? 600 : 0);
  }
  if (query.artist) {
    const a = norm(query.artist), b = norm(item.artist);
    if (a && b && !b.includes(a) && !a.includes(b)) s += 150;
  }
  const t = norm(query.track), u = norm(item.track);
  if (t && u && !t.includes(u) && !u.includes(t)) s += 100;
  return s;
}

const isGood = (item, query, duration) => item && item.synced && score(item, query, duration) < 60;
const usable = (c) => c && !c.instrumental && (c.synced || c.plain);

async function cached(key, fn) {
  const hit = await chrome.storage.session.get(key);
  if (key in hit) return hit[key];
  const value = await fn();
  try { await chrome.storage.session.set({ [key]: value }); } catch { /* caché llena: no pasa nada */ }
  return value;
}

const safely = async (label, fn) => {
  try { return await fn(); } catch (err) { console.warn('[loveLyrics]', label, err); return []; }
};

// Carga automática: LRCLIB primero (como siempre); si no da una letra sincronizada buena, NetEase;
// lyrics.ovh solo si nadie tiene nada. Devuelve el mejor candidato o null.
async function findLyrics({ queries, duration }) {
  return cached('ly2:' + JSON.stringify([queries, Math.round(duration || 0)]), async () => {
    let best = null, bestScore = Infinity;
    const consider = (list, q) => {
      for (const c of list) {
        const sc = score(c, q, duration);
        if (sc < bestScore) { best = c; bestScore = sc; }
      }
    };
    const steps = [
      (q) => safely('lrclib', () => lrclib(q)),
      (q) => safely('netease', () => netease(q, duration, 2))
    ];
    outer: for (const step of steps) {
      for (const q of queries) {
        consider(await step(q), q);
        if (isGood(best, q, duration)) break outer;
      }
    }
    if (!usable(best)) {
      best = null; bestScore = Infinity;
      for (const q of queries) {
        consider(await safely('ovh', () => ovh(q)), q);
        if (usable(best)) break;
      }
    }
    return usable(best) ? best : null;
  });
}

// Todas las letras que encuentran las tres fuentes, de mejor a peor, para elegir a mano desde el popup.
async function findCandidates({ queries, duration }) {
  return cached('cand:' + JSON.stringify([queries, Math.round(duration || 0)]), async () => {
    const all = new Map(); // key -> { c, sc }
    const add = (list, q) => {
      for (const c of list) {
        if (!usable(c)) continue;
        const sc = score(c, q, duration);
        const prev = all.get(c.key);
        if (!prev || sc < prev.sc) all.set(c.key, { c, sc });
      }
    };
    await Promise.all(queries.slice(0, 3).map((q) => Promise.all([
      safely('lrclib', () => lrclib(q)).then((l) => add(l, q)),
      safely('netease', () => netease(q, duration, 4)).then((l) => add(l, q)),
      safely('ovh', () => ovh(q)).then((l) => add(l, q))
    ])));
    // misma letra en la misma fuente (copias que solo cambian en milésimas) una sola vez, y como mucho
    // PER_SOURCE por fuente para que se vean todas las fuentes y no 10 copias de LRCLIB
    const PER_SOURCE = { lrclib: 5, netease: 4, ovh: 2 };
    const seen = new Set(), count = {};
    return [...all.values()].sort((a, b) => a.sc - b.sc).map((x) => x.c).filter((c) => {
      const words = norm((c.synced || c.plain).replace(/\[[^\]]*\]|<[^>]*>/g, ' ')).slice(0, 300);
      const sig = [c.source, c.synced ? 's' : 'p', Math.round(c.duration / 4), words].join('|');
      if (seen.has(sig) || (count[c.source] || 0) >= PER_SOURCE[c.source]) return false;
      seen.add(sig);
      count[c.source] = (count[c.source] || 0) + 1;
      return true;
    });
  });
}

// ---------- programa de escritorio (native messaging) ----------
// Letra transparente sobre el escritorio: LoveLyricsDesktop.exe (carpeta desktop/). El navegador lo abre al
// conectar y lo cierra al cortar la conexión. El puerto solo vive mientras vive el service worker (si este se
// reinicia, el programa recibe EOF, se cierra y se vuelve a abrir al siguiente mensaje), así que guardarlo en
// variables globales es correcto. «Salir» desde la bandeja se recuerda en storage.session para no reabrirlo.
const HOST = 'com.lovelyrics.desktop';
const RETRY_MS = 15000;
let port = null, hostReady = false, hostError = '', lastTry = 0;

// Pestaña «dueña» del escritorio: la primera que suena con una canción. Se queda con él aunque otra pestaña
// de YouTube empiece a reproducir algo (un vídeo cualquiera no le roba la letra). Solo lo suelta si:
//   - se cierra o sale del vídeo (manda 'hide'),
//   - deja de tener una canción con letra (sin letra / error: `weak`), o
//   - el usuario pulsa en el popup de otra pestaña «Mostrar la letra de esta pestaña» (`force`).
// Se guarda en storage.session para que un reinicio del service worker no la deje libre al primero que suene.
// `hostSynced`: el programa abierto ahora ya recibió la configuración y la letra de la dueña.
let owner = null, ownerWeak = false, ownerLoaded = false, hostSynced = false;

async function loadOwner() {
  if (ownerLoaded) return;
  const { desktopOwner } = await chrome.storage.session.get('desktopOwner');
  if (ownerLoaded) return;
  owner = Number.isInteger(desktopOwner?.tab) ? desktopOwner.tab : null;
  ownerWeak = !!desktopOwner?.weak;
  ownerLoaded = true;
}
function setOwner(tab, weak = false) {
  if (owner === tab && ownerWeak === weak) return;
  owner = tab; ownerWeak = weak;
  chrome.storage.session.set({ desktopOwner: { tab, weak } }).catch(() => {});
}
const tabExists = (id) => chrome.tabs.get(id).then(() => true, () => false);

function connectHost() {
  lastTry = Date.now(); hostReady = false; hostSynced = false;
  let p;
  try {
    p = chrome.runtime.connectNative(HOST);
  } catch (err) {
    hostError = String(err?.message || err);
    return;
  }
  port = p;
  p.onMessage.addListener(async (m) => {
    if (m?.type === 'hello') { hostReady = true; hostError = ''; }
    if (m?.type === 'bye') await chrome.storage.session.set({ desktopDismissed: true });
    // desfase ajustado desde el programa (menú de la bandeja o arrastrando la letra): lo guarda la pestaña
    if (m?.type === 'setOffset' && owner !== null && Number.isFinite(m.value)) {
      chrome.tabs.sendMessage(owner, { type: 'setOffset', value: m.value }).catch(() => {});
    }
  });
  p.onDisconnect.addListener(() => {
    hostError = chrome.runtime.lastError?.message || 'El programa de escritorio se cerró';
    if (port === p) { port = null; hostReady = false; hostSynced = false; }
  });
}

// msg: { items, take, force, weak }
//   take  — la pestaña quiere el escritorio (manda config + letra + estado completos)
//   force — se lo quita a la dueña actual (botón «Mostrar esta pestaña» del popup)
//   weak  — la pestaña no tiene una canción con letra: si es la dueña, otra que suene puede quitárselo
async function handleDesktop(msg, tabId) {
  const { desktopDismissed } = await chrome.storage.session.get('desktopDismissed');
  if (desktopDismissed) return { status: 'error', error: 'Cerrado desde la bandeja', dismissed: true };
  if (!port && Date.now() - lastTry > RETRY_MS) connectHost();
  if (!port) return { status: 'error', error: hostError };
  if (!hostReady) return { status: 'pending' };
  await loadOwner();
  if (owner !== null && owner !== tabId && !(await tabExists(owner))) setOwner(null);
  const items = msg.items || [];
  if (msg.take && tabId !== null && (owner === null || owner === tabId || ownerWeak || msg.force)) {
    setOwner(tabId, !!msg.weak);
    hostSynced = true;
  }
  if (tabId !== null && tabId === owner) {
    if (hostSynced) for (const item of items) port.postMessage(item);
    if (items.some((i) => i.type === 'hide')) setOwner(null);
    else setOwner(tabId, !!msg.weak);
  }
  const mine = tabId !== null && tabId === owner;
  return {
    status: 'ok',
    owner: mine,
    needSync: mine && !hostSynced,   // es la dueña pero el programa se acaba de (re)abrir
    canTake: !mine && (owner === null || ownerWeak),
    otherOwner: !mine && owner !== null
  };
}

chrome.tabs.onRemoved.addListener(async (tabId) => {
  await loadOwner();
  if (tabId !== owner) return;
  setOwner(null);
  if (port && hostReady) port.postMessage({ type: 'hide' });
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === 'desktop') {
    (async () => sendResponse(await handleDesktop(msg, sender.tab?.id ?? null)))();
    return true;
  }
  if (msg?.type === 'desktopRetry') {
    (async () => {
      await chrome.storage.session.remove('desktopDismissed');
      lastTry = 0;
      sendResponse({ ok: true });
    })();
    return true;
  }
  return false;
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  const handlers = { findLyrics, findCandidates };
  if (!(msg?.type in handlers) || !Array.isArray(msg.queries)) return false;
  (async () => {
    try {
      sendResponse({ ok: true, result: await handlers[msg.type](msg) });
    } catch (err) {
      sendResponse({ ok: false, error: String(err?.message || err) });
    }
  })();
  return true;
});
