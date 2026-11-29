// Grabación del vídeo de loveLyrics: Chromium limpio de Playwright (perfil nuevo, sin datos del usuario) con la extensión
// cargada, maximizado en la Kamvas 13, reproduciendo la canción de DEMOSTRACIÓN (video\demo\), no YouTube.
//
// La página de demo se sirve con ctx.route() en una dirección de vídeo (www.youtube.com/watch?v=…) para que la extensión
// se cargue tal cual, sin tocar su manifest; NINGUNA petición sale a YouTube (todo lo de ese dominio se contesta aquí).
// La búsqueda de letras (lrclib.net) devuelve video\demo\cancion.lrc; las otras fuentes, nada.
//
// grabar(nombre, fn): arranca OBS (obs-websocket), registra el ratón real (cursor.ps1) y las marcas de fn, para OBS y deja
// capturas\<nombre>.mp4 + capturas\<nombre>.json {marcas, cursor} con tiempos desde el inicio de la grabación y el cursor
// en píxeles de la captura (1920x1080 de la Kamvas). cortar.js usa ese json para los clips del montaje.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { spawn, execFileSync } = require('child_process');
const PW = process.env.PLAYWRIGHT_CORE ||
  path.resolve(__dirname, '../../../../CEREBRO/herramientas/prueba/node_modules/playwright-core'); // chromium-1255 instalado ahí
const { chromium } = require(PW);
const { conectar } = require('./obs');

const H = path.resolve(__dirname, '..');                 // video\herramientas
const VIDEO = path.resolve(H, '..');                     // video
const EXT = path.resolve(VIDEO, '..');                   // carpeta de la extensión (loveLyrics)
const DEMO = path.join(VIDEO, 'demo');
const CAPTURAS = path.join(VIDEO, 'capturas');
const UDD = path.join(__dirname, 'perfil');              // perfil de Chromium solo para grabar (fuera de git)
// Kamvas 13: monitor 1920x1080 físico con su esquina en (4,1080) de Windows (los otros: principal 0,0 y vertical a la izquierda)
const KAMVAS = { x: +(process.env.KAMVAS_X ?? 4), y: +(process.env.KAMVAS_Y ?? 1080) };
const URL_DEMO = 'https://www.youtube.com/watch?v=demoLLyric1';
const CANCION = { artista: 'Aurora Demo', titulo: 'Brilla en la pantalla', duracion: 96 };

const key = fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8').match(/"key":\s*"([^"]+)/)[1];
const hex = crypto.createHash('sha256').update(Buffer.from(key, 'base64')).digest('hex').slice(0, 32);
const EXT_ID = [...hex].map(c => String.fromCharCode(97 + parseInt(c, 16))).join('');
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ratón real en coordenadas de la captura (se pasan a físicas sumando la esquina de la Kamvas)
function raton(puntos, modo = '') {
  const fis = puntos.map(([x, y, ms]) => `${x + KAMVAS.x},${y + KAMVAS.y}${ms ? '@' + ms : ''}`).join(';');
  const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(H, 'raton.ps1'), '-Puntos', fis];
  if (modo) args.push(modo); // '-SinPulsar' | '-Clic' | '' (arrastre)
  execFileSync('powershell', args, { stdio: 'inherit' });
}
const ps = (archivo, ...a) => execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(H, archivo), ...a],
  { stdio: 'inherit' });

async function abrir({ modo = 'desktop' } = {}) {
  if (!fs.existsSync(UDD)) {
    fs.mkdirSync(path.join(UDD, 'Default'), { recursive: true });
    fs.writeFileSync(path.join(UDD, 'Default', 'Preferences'), JSON.stringify({
      extensions: { pinned_extensions: [EXT_ID] }, intl: { accept_languages: 'es-ES,es' },
      browser: { has_seen_welcome_page: true }, translate: { enabled: false }
    }));
  }
  const ctx = await chromium.launchPersistentContext(UDD, {
    headless: false, viewport: null, locale: 'es-ES',
    ignoreDefaultArgs: ['--disable-extensions', '--enable-automation', '--disable-component-extensions-with-background-pages'],
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, '--window-position=10,1090',
      '--window-size=1270,680', '--lang=es-ES', '--no-first-run', '--autoplay-policy=no-user-gesture-required',
      '--hide-crash-restore-bubble',
      // que el vídeo y la letra sigan con la ventana minimizada o tapada (Chrome pausa o frena lo que no se ve)
      '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
      '--disable-background-media-suspend', '--disable-features=BackgroundVideoTrackOptimization,IntensiveWakeUpThrottling']
  });
  // la página de demo y sus archivos; nada sale a YouTube
  await ctx.route(/^https:\/\/(www\.)?youtube\.com\//, r => {
    const u = new URL(r.request().url());
    if (u.pathname === '/watch') return r.fulfill({ path: path.join(DEMO, 'index.html'), contentType: 'text/html; charset=utf-8' });
    const f = path.join(DEMO, path.basename(u.pathname));
    if (u.pathname.startsWith('/demo/') && fs.existsSync(f)) return r.fulfill({ path: f });
    return r.fulfill({ status: 404, body: '' });
  });
  // la letra: la de la canción de demo, como si la devolviera la búsqueda
  const lrc = fs.readFileSync(path.join(DEMO, 'cancion.lrc'), 'utf8');
  const letra = [{ id: 990001, trackName: CANCION.titulo, artistName: CANCION.artista, albumName: 'Demo', duration: CANCION.duracion,
    instrumental: false, syncedLyrics: lrc, plainLyrics: lrc.replace(/\[[^\]]*\]/g, '').trim() }];
  await ctx.route(/^https:\/\/lrclib\.net\//, r => r.fulfill({ json: letra }));
  await ctx.route(/^https:\/\/(music\.163\.com|api\.lyrics\.ovh)\//, r => r.fulfill({ json: {} }));

  let sw = ctx.serviceWorkers().find(w => w.url().includes(EXT_ID));
  if (!sw) sw = await ctx.waitForEvent('serviceworker', { predicate: w => w.url().includes(EXT_ID), timeout: 15000 });
  await sw.evaluate((m) => chrome.storage.sync.set({ enabled: true, mode: m, fontSize: 44, context: 1, gradient: true,
    glow: true, posX: 0.5, posY: 0.52 }), modo);
  ctx._sw = sw;
  const page = ctx.pages()[0] || await ctx.newPage();
  const s = await ctx.newCDPSession(page);
  const { windowId } = await s.send('Browser.getWindowForTarget');
  await s.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'maximized' } });
  ctx._ventana = async (windowState) => s.send('Browser.setWindowBounds', { windowId, bounds: { windowState } });
  return { ctx, page };
}

// abre la canción de demo y espera a que suene y a que la letra esté cargada (frases en el panel o en el escritorio)
async function cancion(page) {
  await page.goto(URL_DEMO, { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 60; i++) {
    const t = await page.evaluate(() => { const v = document.querySelector('video'); if (v?.paused) v.play().catch(() => {}); return v ? v.currentTime : 0; });
    if (t > 1) break;
    await sleep(500);
  }
  await page.mouse.move(5, 300); // el ratón de Playwright fuera del vídeo
  await sleep(2500);
}

// graba una toma con OBS; fn(marca) hace la acción y llama marca('nombre') en cada momento que luego se corta.
// ENSAYO=1: no graba; en cada marca guarda una foto de la escena de OBS en video\revision\ensayo-<nombre>-<marca>.png
// La escena «Video loveLyrics» (captura de la Kamvas) y el lienzo 1920x1080 a 30 fps se ponen solo para la toma: lo que el
// usuario tenía en OBS (otra escena activa, lienzo vertical para la cámara…) se deja como estaba al terminar.
const ESCENA = 'Video loveLyrics';
async function prepararObs(obs) {
  const { currentProgramSceneName: antes } = await obs.llamar('GetCurrentProgramScene');
  const vid = await obs.llamar('GetVideoSettings');
  const lienzo = { baseWidth: 1920, baseHeight: 1080, outputWidth: 1920, outputHeight: 1080, fpsNumerator: 30, fpsDenominator: 1 };
  const cambia = Object.keys(lienzo).some(k => vid[k] !== lienzo[k]);
  if (cambia) await obs.llamar('SetVideoSettings', lienzo);
  if (antes !== ESCENA) await obs.llamar('SetCurrentProgramScene', { sceneName: ESCENA });
  return async () => {
    if (antes !== ESCENA) await obs.llamar('SetCurrentProgramScene', { sceneName: antes }).catch(e => console.error(e.message));
    if (cambia) await obs.llamar('SetVideoSettings', vid).catch(e => console.error(e.message));
  };
}
async function grabar(nombre, fn) {
  if (process.env.ENSAYO) {
    const obs = await conectar(), t0 = Date.now(), fotos = [];
    const escena = ESCENA, restaurar = await prepararObs(obs);
    const marca = m => {
      console.log(`[${((Date.now() - t0) / 1000).toFixed(2)}] ${m}`);
      fotos.push(obs.llamar('SaveSourceScreenshot', { sourceName: escena, imageFormat: 'png', imageWidth: 960, imageHeight: 540,
        imageFilePath: path.join(VIDEO, 'revision', `ensayo-${nombre}-${m}.png`) }).catch(e => console.error(e.message)));
    };
    try { await fn(marca); } finally { marca('fin'); await Promise.all(fotos); await restaurar(); obs.cerrar(); }
    return;
  }
  const cursor = [], marcas = {};
  const log = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(H, 'cursor.ps1')]);
  let resto = '';
  log.stdout.on('data', d => {
    const ls = (resto + d).split(/\r?\n/); resto = ls.pop();
    for (const l of ls) { const [ms, x, y, b] = l.trim().split(' ').map(Number); if (ms) cursor.push([ms, x - KAMVAS.x, y - KAMVAS.y, b]); }
  });
  const obs = await conectar();
  const st = await obs.llamar('GetRecordStatus');
  if (st.outputActive) throw new Error('OBS ya está grabando');
  const restaurar = await prepararObs(obs);
  await obs.llamar('StartRecord');
  const t0 = Date.now();
  const marca = m => { marcas[m] = +((Date.now() - t0) / 1000).toFixed(3); console.log(`[${marcas[m].toFixed(2)}] ${m}`); };
  let error = null;
  try { await fn(marca); } catch (e) { error = e; }
  marca('fin');
  const { outputPath } = await obs.llamar('StopRecord');
  await sleep(800);
  await restaurar();
  obs.cerrar(); log.kill();
  await sleep(1500);
  const mp4 = path.join(CAPTURAS, nombre + '.mp4');
  if (outputPath && fs.existsSync(outputPath)) { if (fs.existsSync(mp4)) fs.unlinkSync(mp4); fs.renameSync(outputPath, mp4); }
  fs.writeFileSync(path.join(CAPTURAS, nombre + '.json'), JSON.stringify({ archivo: nombre + '.mp4', inicio: t0, marcas,
    cursor: cursor.filter(c => c[0] >= t0).map(([ms, x, y, b]) => [+((ms - t0) / 1000).toFixed(3), x, y, b]) }));
  console.log('toma:', mp4);
  if (error) throw error;
}

module.exports = { abrir, cancion, grabar, raton, ps, sleep, EXT_ID, KAMVAS, VIDEO, CAPTURAS };
