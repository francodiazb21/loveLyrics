// loveLyrics — orquestador en la página de YouTube: detecta cambios de canción, pide la letra
// al service worker y sincroniza el panel con el tiempo del vídeo.
(() => {
  if (globalThis.__loveLyricsLoaded) return;
  globalThis.__loveLyricsLoaded = true;

  const t = LL.t;
  const S = {
    settings: { ...LL.DEFAULTS },
    info: null,          // resultado de LL.identify()
    pendingSig: null,    // firma vista en el último sondeo (para esperar a que se estabilice)
    loadedSig: null,     // firma de la canción cuya letra está cargada
    phase: 'idle',       // idle | searching | found | notfound | error
    lyrics: null,        // candidato cargado (LRCLIB, NetEase o lyrics.ovh; ver background.js)
    picked: false,       // la letra la eligió el usuario en el popup (se recuerda por vídeo)
    queries: [],         // búsquedas de la canción actual y duración del vídeo (para pedir alternativas)
    duration: 0,
    candidates: null,    // null | Promise | lista de letras de todas las fuentes
    lines: [],
    approx: false,
    offset: 0,           // segundos; positivo = la letra va más tarde
    status: '',          // mensaje temporal visible en el panel
    statusTimer: 0,
    looping: false,
    loopGen: 0,
    desktop: { status: 'off', error: '' } // programa de escritorio: off | pending | ok | error
  };

  const overlay = new LL.Overlay({
    onOffset: (d) => setOffset(S.offset + d),
    onClose: () => chrome.storage.sync.set({ enabled: false }),
    onMove: (posX, posY) => chrome.storage.sync.set({ posX, posY }),
    onPipSize: (pipW, pipH) => { if (alive()) chrome.storage.sync.set({ pipW, pipH }); },
    onPipChange: (open) => {
      if (open && !S.info) setStatus(t('Esperando una canción…'), 0);
      if (!open && !S.lines.length) setStatus('');
      refreshVisibility();
      startLoop(true);
      sync(true);
    },
    onError: (text) => setStatus(text, 6000)
  });

  const video = () => document.querySelector('video.html5-main-video') || document.querySelector('video');
  const adShowing = () => !!document.querySelector('#movie_player.ad-showing');
  const alive = () => { try { return !!chrome.runtime?.id; } catch { return false; } };
  const signature = (info) => (info ? info.videoId + '|' + info.rawTitle : null);
  const playing = () => { const v = video(); return !!v && !v.paused && !adShowing(); };

  // ---------- letra elegida a mano: se recuerda por vídeo y por canción ----------
  // `pick:<videoId>` = este vídeo; `song:<artista título>` = la misma canción en cualquier otro vídeo
  // (videoclip, audio, lyric video, YouTube Music). Las claves de canción salen de las búsquedas con
  // artista (no de las de solo título, que chocarían entre canciones) y del artista/título de la letra.
  const normKey = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  function songKeys(queries, lyrics) {
    const keys = new Set();
    const add = (artist, track) => {
      const k = normKey(`${artist || ''} ${track || ''}`);
      if (artist && track && k.includes(' ')) keys.add('song:' + k);
    };
    for (const q of queries || []) add(q.artist, q.track);
    if (lyrics) add(lyrics.artist, lyrics.track);
    return [...keys];
  }
  async function savePick(info, c) {
    const data = { ['pick:' + info.videoId]: c };
    for (const k of songKeys(S.queries, c)) data[k] = c;
    await chrome.storage.local.set(data);
  }
  async function findPick(info, queries) {
    const pickKey = 'pick:' + info.videoId;
    const keys = [pickKey, ...songKeys(queries)];
    const got = await chrome.storage.local.get(keys);
    for (const k of keys) if (got[k]?.synced || got[k]?.plain) return got[k];
    return null;
  }
  // Olvida la elección de este vídeo y la de la canción (con lo que se buscó y con la letra cargada).
  async function forgetPick(info, queries = S.queries) {
    const keys = ['pick:' + info.videoId, ...songKeys(queries, S.picked ? S.lyrics : null)];
    await chrome.storage.local.remove(keys);
  }

  // ---------- programa de escritorio (letra transparente fuera del navegador) ----------
  // Si está instalado, la letra se ve allí y el panel de la página se oculta. Si no, se usa el panel.
  // Solo una pestaña «posee» el escritorio: la que está sonando (needSync = otra pestaña lo tiene).
  const desktopWanted = () => S.settings.enabled && S.settings.mode === 'desktop' && alive();
  const desktopActive = () => desktopWanted() && S.desktop.status === 'ok';

  const dConfig = () => ({
    type: 'config', lang: LL.lang, fontSize: S.settings.fontSize, color: S.settings.color, context: S.settings.context,
    gradient: S.settings.gradient, color2: S.settings.color2, outline: S.settings.outline,
    glow: S.settings.glow, glowColor: S.settings.glowColor, glowSize: S.settings.glowSize
  });
  const dContent = () => (S.lines.length
    ? { type: 'lyrics', lines: S.lines, approx: S.approx, title: S.lyrics ? `${S.lyrics.artist} – ${S.lyrics.track}` : '' }
    : { type: 'status', text: S.info ? S.status : '' });
  const dState = () => {
    const v = video();
    return { type: 'state', t: v ? v.currentTime - S.offset : 0, playing: playing(), rate: v?.playbackRate || 1, offset: S.offset };
  };

  // Sin canción con letra (vídeo cualquiera, sin letra, error): esta pestaña no le quita el escritorio a la
  // que lo tiene, y si es la dueña, otra pestaña con música puede quitárselo.
  const weak = () => !S.info || !(S.phase === 'found' || S.phase === 'searching');

  async function desktopSend(items, take = false, force = false) {
    if (!desktopWanted()) return;
    let r;
    try {
      r = await chrome.runtime.sendMessage({ type: 'desktop', items, take, force, weak: weak() });
    } catch (err) {
      r = { status: 'error', error: String(err?.message || err) };
    }
    if (!r) return;
    const changed = r.status !== S.desktop.status || r.owner !== S.desktop.owner;
    S.desktop = r;
    if (changed) refreshVisibility();
    if (take || r.status !== 'ok' || !S.info) return;
    // es la dueña y el programa se acaba de abrir, o el escritorio está libre y esta pestaña suena una canción
    if (r.needSync || (r.canTake && playing() && !weak())) {
      await desktopSend([dConfig(), dContent(), dState()], true);
    }
  }
  // botón del popup: mostrar en el escritorio la letra de esta pestaña aunque otra lo tenga
  const desktopTakeOver = () => desktopSend([dConfig(), dContent(), dState()], true, true);
  const pushContent = () => desktopSend([dContent(), dState()]);
  const pushState = () => desktopSend([dState()]);

  // ---------- ajustes ----------
  (async () => {
    S.settings = await LL.loadSettings();
    LL.setLang(S.settings.lang);
    overlay.applySettings(S.settings);
    refreshVisibility();
  })();
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    const wasWanted = desktopWanted();
    for (const [k, { newValue }] of Object.entries(changes)) {
      if (k in LL.DEFAULTS) S.settings[k] = newValue ?? LL.DEFAULTS[k];
    }
    LL.setLang(S.settings.lang);
    overlay.applySettings(S.settings);
    if ('enabled' in changes && !S.settings.enabled) overlay.closePip();
    if (wasWanted && !desktopWanted()) {
      // se apagó o se pasó a «en la página»: vaciar el escritorio
      chrome.runtime.sendMessage({ type: 'desktop', items: [{ type: 'hide' }] }).catch(() => {});
      S.desktop = { status: 'off', error: '' };
    } else if (desktopWanted()) {
      desktopSend([dConfig(), dContent(), dState()]);
    }
    refreshVisibility();
  });

  function refreshVisibility() {
    const show = S.settings.enabled && !!S.info && !adShowing() && (S.lines.length > 0 || !!S.status) && !desktopActive();
    overlay.setVisible(show);
  }

  // Mensaje en el panel; ms = 0 lo deja fijo hasta el siguiente.
  function setStatus(text, ms = 5000) {
    clearTimeout(S.statusTimer);
    S.status = text || '';
    overlay.setStatus(S.status);
    if (S.status && ms) {
      S.statusTimer = setTimeout(() => {
        // en la ventana flotante sin letra, mejor dejar el aviso que una ventana vacía
        if (overlay.pip && !S.lines.length) return;
        setStatus('');
      }, ms);
    }
    refreshVisibility();
    pushContent();
  }

  // ---------- desfase por canción ----------
  async function setOffset(sec) {
    S.offset = Math.round(sec * 10) / 10;
    overlay.setOffset(S.offset);
    sync(true);
    pushState();
    if (S.lyrics?.id) await chrome.storage.local.set({ ['off:' + S.lyrics.id]: S.offset });
  }

  // ---------- búsqueda ----------
  async function load(info) {
    const sig = signature(info);
    S.loadedSig = sig; S.info = info; S.phase = 'searching'; S.lyrics = null; S.picked = false;
    S.candidates = null;
    S.lines = []; overlay.setLines([]); S.offset = 0; overlay.setOffset(0);
    setStatus(t('Buscando letra…'), 0);

    let queries = info.queries;
    const ovKey = 'ovr:' + info.videoId;
    const ov = (await chrome.storage.local.get(ovKey))[ovKey];
    if (ov?.track) {
      queries = ov.artist
        ? [{ artist: ov.artist, track: ov.track }, { track: `${ov.artist} ${ov.track}` }]
        : [{ track: ov.track }];
      info.artist = ov.artist; info.track = ov.track; info.override = true;
    }

    const v = video();
    const duration = v && isFinite(v.duration) && !adShowing() ? v.duration : 0;
    S.queries = queries; S.duration = duration;

    // letra elegida a mano en el popup para este vídeo o esta canción: se usa tal cual, sin buscar
    const pick = await findPick(info, queries);
    if (S.loadedSig !== sig) return;
    if (pick) {
      S.picked = true;
      await applyLyrics(pick);
      return;
    }

    let res;
    try {
      res = await chrome.runtime.sendMessage({ type: 'findLyrics', queries, duration });
    } catch (err) {
      res = { ok: false, error: String(err?.message || err) };
    }
    if (S.loadedSig !== sig) return; // cambió de canción mientras buscábamos

    if (!res?.ok) {
      S.phase = 'error';
      setStatus(t('loveLyrics: error al buscar la letra'));
      return;
    }
    if (!res.result) {
      S.phase = 'notfound';
      setStatus(t('Sin letra para «{song}»', { song: (info.artist ? info.artist + ' – ' : '') + info.track }));
      return;
    }
    await applyLyrics(res.result);
  }

  // Muestra un candidato (de la carga automática o elegido en el popup) con su desfase guardado.
  async function applyLyrics(result) {
    const sig = S.loadedSig;
    S.lyrics = result; S.phase = 'found';
    S.approx = !result.synced;
    S.lines = result.synced
      ? LL.parseLRC(result.synced)
      : LL.estimatePlain(result.plain, S.duration || result.duration);
    overlay.setLines(S.lines, { approx: S.approx });
    const offKey = 'off:' + result.id;
    const off = (await chrome.storage.local.get(offKey))[offKey] || 0;
    if (S.loadedSig !== sig) return;
    S.offset = off;
    overlay.setOffset(S.offset);
    setStatus('');
    sync(true);
  }

  // ---------- otras letras (todas las fuentes) para elegir desde el popup ----------
  function candidates() {
    if (!S.candidates && S.queries.length) {
      const sig = S.loadedSig;
      S.candidates = chrome.runtime.sendMessage({ type: 'findCandidates', queries: S.queries, duration: S.duration })
        .then((r) => (r?.ok && Array.isArray(r.result) ? r.result : []))
        .catch(() => [])
        .then((list) => { if (S.loadedSig === sig) S.candidates = list; return list; });
    }
    return S.candidates;
  }

  const preview = (c) => (c.synced ? LL.parseLRC(c.synced).map((l) => l.text) : (c.plain || '').split(/\r?\n/))
    .map((s) => s.trim()).filter((s) => s && s !== '♪').slice(0, 2).join(' / ').slice(0, 90);

  const summary = (list) => (Array.isArray(list) ? list.map((c) => ({
    key: c.key, source: c.source, artist: c.artist, track: c.track, album: c.album,
    duration: c.duration, synced: !!c.synced, preview: preview(c), current: !!S.lyrics && c.key === S.lyrics.key
  })) : null);

  // Sondeo: YouTube es una SPA y el título tarda en actualizarse tras navegar.
  // Se busca cuando la misma firma se ve dos veces seguidas.
  function poll() {
    if (!alive()) { clearInterval(pollTimer); overlay.setVisible(false); return; }
    const info = LL.identify();
    const sig = signature(info);
    if (!info) {
      if (S.info) {
        S.info = null; S.loadedSig = null; S.lines = []; S.lyrics = null; S.phase = 'idle';
        S.picked = false; S.candidates = null; S.queries = [];
        overlay.setLines([]); setStatus(overlay.pip ? t('Esperando una canción…') : '', 0);
        desktopSend([{ type: 'hide' }]);
      }
    } else if (sig !== S.loadedSig && sig === S.pendingSig) {
      load(info);
    } else if (S.info) {
      pushState(); // latido: corrige la deriva del reloj del escritorio y detecta si se instaló/cerró
    }
    S.pendingSig = sig;
    refreshVisibility();
    attachVideo();
  }
  const pollTimer = setInterval(poll, 1000);
  document.addEventListener('yt-navigate-finish', () => setTimeout(poll, 300));

  // Alt+L abre/cierra la ventana flotante (una tecla cuenta como gesto del usuario en la página).
  window.addEventListener('keydown', (e) => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === 'KeyL' && S.settings.enabled) {
      e.preventDefault(); e.stopPropagation();
      overlay.togglePip();
    }
  }, true);

  // ---------- sincronización con el vídeo ----------
  let boundVideo = null;
  function attachVideo() {
    const v = video();
    if (!v || v === boundVideo) return;
    boundVideo = v;
    for (const ev of ['play', 'playing', 'seeked', 'ratechange']) v.addEventListener(ev, () => { startLoop(); pushState(); });
    v.addEventListener('timeupdate', () => sync());
    v.addEventListener('pause', () => { S.loopGen++; S.looping = false; sync(true); pushState(); });
    startLoop();
  }
  window.addEventListener('pagehide', () => desktopSend([{ type: 'hide' }]));

  // Bucle por fotogramas en la ventana visible (la página o la flotante). Con la pestaña oculta y sin
  // ventana flotante no hay fotogramas, pero 'timeupdate' sigue sincronizando. `restart` descarta el
  // bucle anterior (p. ej. al abrir/cerrar la ventana flotante, que cambia de ventana).
  function startLoop(restart = false) {
    if (S.looping && !restart) return;
    const gen = ++S.loopGen;
    S.looping = true;
    const tick = () => {
      if (gen !== S.loopGen) return;
      sync();
      const v = video();
      if (v && !v.paused) overlay.requestFrame(tick);
      else S.looping = false;
    };
    overlay.requestFrame(tick);
  }

  function sync(force) {
    if (!S.lines.length) return;
    const v = video();
    if (!v) return;
    if (force) overlay.current = -2; // repinta todas las frases
    overlay.show(LL.lineAt(S.lines, v.currentTime - S.offset));
  }

  // ---------- mensajes del popup ----------
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    const types = ['status', 'offset', 'setOffset', 'resetOffset', 'override', 'clearOverride', 'research', 'pick', 'clearPick', 'desktopTake'];
    if (!types.includes(msg?.type)) return false;
    (async () => {
      const current = () => S.info || LL.identify();
      if (msg.type === 'desktopTake' && S.info) await desktopTakeOver();
      if (msg.type === 'offset') await setOffset(S.offset + (msg.delta || 0));
      if (msg.type === 'setOffset' && Number.isFinite(msg.value)) await setOffset(Math.max(-60, Math.min(60, msg.value)));
      if (msg.type === 'resetOffset') await setOffset(0);
      if (msg.type === 'override' && current()) {
        // otro nombre = otra canción: la elección de este vídeo ya no vale (la de la canción anterior se queda)
        await chrome.storage.local.remove('pick:' + current().videoId);
        await chrome.storage.local.set({ ['ovr:' + current().videoId]: { artist: msg.artist || '', track: msg.track } });
        await load(LL.identify() || current());
      }
      if (msg.type === 'clearOverride' && current()) {
        // vuelta a lo automático: también se olvida lo elegido para el nombre detectado
        const auto = LL.identify() || current();
        await forgetPick(current());
        await forgetPick(auto, auto.queries);
        await chrome.storage.local.remove('ovr:' + current().videoId);
        await load(LL.identify() || current());
      }
      if (msg.type === 'research' && LL.identify()) await load(LL.identify());
      if (msg.type === 'pick' && S.info) {
        const list = await candidates();
        const c = Array.isArray(list) ? list.find((x) => x.key === msg.key) : null;
        if (c) {
          if (S.picked) await forgetPick(S.info); // la elección anterior pudo dejar claves con otro artista/título
          await savePick(S.info, c);
          S.picked = true;
          await applyLyrics(c);
        }
      }
      if (msg.type === 'clearPick' && current()) {
        await forgetPick(current());
        const keep = S.candidates;
        await load(LL.identify() || current());
        if (Array.isArray(keep)) S.candidates = keep; // la lista de alternativas no cambia
      }
      // la lista de alternativas se pide en segundo plano la primera vez que el popup la quiere
      if (msg.withCandidates && S.info && S.phase !== 'searching') candidates();
      sendResponse({
        onWatch: !!S.info,
        artist: S.info?.artist || '',
        track: S.info?.track || '',
        rawTitle: S.info?.rawTitle || '',
        override: !!S.info?.override,
        phase: S.phase,
        approx: S.approx,
        offset: S.offset,
        match: S.lyrics ? { artist: S.lyrics.artist, track: S.lyrics.track, album: S.lyrics.album, source: S.lyrics.source || 'lrclib' } : null,
        picked: S.picked,
        candidates: summary(S.candidates),
        candidatesLoading: !!S.candidates && !Array.isArray(S.candidates),
        desktop: S.desktop
      });
    })();
    return true;
  });

  poll();
})();
