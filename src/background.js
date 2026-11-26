// loveLyrics — service worker: busca letras en LRCLIB (https://lrclib.net) y las cachea por sesión.
// Sin estado en variables globales: la caché vive en chrome.storage.session.

const API = 'https://lrclib.net/api';
const CLIENT = 'loveLyrics 0.1.0 (browser extension)';

async function apiSearch(params) {
  const url = new URL(API + '/search');
  for (const [k, v] of Object.entries(params)) if (v) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { 'Lrclib-Client': CLIENT } });
  if (res.status === 404) return [];
  if (!res.ok) throw new Error('LRCLIB HTTP ' + res.status);
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function score(item, query, duration) {
  let s = 0;
  if (!item.syncedLyrics) s += item.plainLyrics ? 400 : 2000;
  if (item.instrumental) s += 1500;
  if (duration && item.duration) {
    const diff = Math.abs(item.duration - duration);
    s += diff * 4 + (diff > 15 ? 600 : 0);
  }
  if (query.artist) {
    const a = norm(query.artist), b = norm(item.artistName);
    if (a && b && !b.includes(a) && !a.includes(b)) s += 150;
  }
  const t = norm(query.track), u = norm(item.trackName);
  if (t && u && !t.includes(u) && !u.includes(t)) s += 100;
  return s;
}

const isGood = (item, query, duration) => item && item.syncedLyrics && score(item, query, duration) < 60;

async function findLyrics({ queries, duration }) {
  const key = 'ly:' + JSON.stringify([queries, Math.round(duration || 0)]);
  const cached = await chrome.storage.session.get(key);
  if (key in cached) return cached[key];

  let best = null, bestScore = Infinity;
  for (const q of queries) {
    let items = [];
    try {
      items = q.artist
        ? await apiSearch({ track_name: q.track, artist_name: q.artist })
        : await apiSearch({ q: q.track });
    } catch (err) {
      console.warn('[loveLyrics]', err);
      continue;
    }
    for (const it of items) {
      const sc = score(it, q, duration);
      if (sc < bestScore) { best = it; bestScore = sc; }
    }
    if (isGood(best, q, duration)) break;
  }

  const result = best && !best.instrumental && (best.syncedLyrics || best.plainLyrics)
    ? {
        id: best.id,
        artist: best.artistName,
        track: best.trackName,
        album: best.albumName,
        duration: best.duration,
        synced: best.syncedLyrics || null,
        plain: best.plainLyrics || null
      }
    : null;
  try { await chrome.storage.session.set({ [key]: result }); } catch { /* caché llena: no pasa nada */ }
  return result;
}

// ---------- programa de escritorio (native messaging) ----------
// Letra transparente sobre el escritorio: LoveLyricsDesktop.exe (carpeta desktop/). El navegador lo abre al
// conectar y lo cierra al cortar la conexión. El puerto solo vive mientras vive el service worker (si este se
// reinicia, el programa recibe EOF, se cierra y se vuelve a abrir al siguiente mensaje), así que guardarlo en
// variables globales es correcto. «Salir» desde la bandeja se recuerda en storage.session para no reabrirlo.
const HOST = 'com.lovelyrics.desktop';
const RETRY_MS = 15000;
let port = null, hostReady = false, hostError = '', lastTry = 0;
let syncedTab = null; // pestaña cuya letra muestra el programa

function connectHost() {
  lastTry = Date.now(); hostReady = false; syncedTab = null;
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
    if (m?.type === 'setOffset' && syncedTab !== null && Number.isFinite(m.value)) {
      chrome.tabs.sendMessage(syncedTab, { type: 'setOffset', value: m.value }).catch(() => {});
    }
  });
  p.onDisconnect.addListener(() => {
    hostError = chrome.runtime.lastError?.message || 'El programa de escritorio se cerró';
    if (port === p) { port = null; hostReady = false; syncedTab = null; }
  });
}

async function handleDesktop(msg, tabId) {
  const { desktopDismissed } = await chrome.storage.session.get('desktopDismissed');
  if (desktopDismissed) return { status: 'error', error: 'Cerrado desde la bandeja', dismissed: true };
  if (!port && Date.now() - lastTry > RETRY_MS) connectHost();
  if (!port) return { status: 'error', error: hostError };
  if (!hostReady) return { status: 'pending' };
  if (msg.take) syncedTab = tabId;
  if (tabId === syncedTab) {
    for (const item of msg.items || []) port.postMessage(item);
    if ((msg.items || []).some((i) => i.type === 'hide')) syncedTab = null;
  }
  return { status: 'ok', needSync: tabId !== syncedTab, noOwner: syncedTab === null };
}

chrome.tabs.onRemoved.addListener((tabId) => {
  if (tabId === syncedTab && port && hostReady) { port.postMessage({ type: 'hide' }); syncedTab = null; }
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
  if (msg?.type !== 'findLyrics') return false;
  (async () => {
    try {
      sendResponse({ ok: true, result: await findLyrics(msg) });
    } catch (err) {
      sendResponse({ ok: false, error: String(err?.message || err) });
    }
  })();
  return true;
});
