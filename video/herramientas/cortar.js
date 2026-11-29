// Corta los clips del montaje de las tomas de OBS (capturas\<toma>.mp4) usando sus marcas (capturas\<toma>.json):
// remotion\public\capturas\<clip>.mp4 (sin sonido, 30 fps) + <clip>.json {dur, cursor:[[t,x,y,pulsado]], marcas} con los
// tiempos desde el inicio del clip y el ratón en píxeles de la captura. Video.tsx usa el json para resaltar el cursor
// y acercar la imagen siguiéndolo.            node cortar.js [clip…]   (sin argumentos: todos)
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const V = path.resolve(__dirname, '..');
const FFBIN = path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Packages',
  'Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe', 'ffmpeg-9.1-full_build', 'bin');
const ff = (exe) => (fs.existsSync(path.join(FFBIN, exe + '.exe')) ? path.join(FFBIN, exe + '.exe') : exe);

// clip: toma, desde = marca (o 'pulsa' = primer momento con el botón pulsado) + desplazamiento, dur en segundos
const CLIPS = {
  gancho:    { toma: 'toma-demo', marca: 'gancho', mas: -0.6, dur: 4.2 },     // Paint vacío → la letra aparece de golpe
  letra:     { toma: 'toma-demo', marca: 'video', mas: 0.5, dur: 9 },         // letra sobre el vídeo de la canción
  icono:     { toma: 'toma-demo', marca: 'clic', mas: -2.3, dur: 7.5 },       // el ratón va al icono, clic y ventana
  pestanas:  { toma: 'toma-demo', marca: 'pestanas', mas: 0.3, dur: 10 },     // «antes»: pestañas y búsqueda
  minimizar: { toma: 'toma-demo', marca: 'minimizar', mas: -0.6, dur: 5.4 },  // se minimiza y la letra sigue sobre Paint
  encima:    { toma: 'toma-demo', marca: 'gancho', mas: 1.2, dur: 11.5 },     // letra sobre Paint y el ratón a la barra de tareas
  arrastre:  { toma: 'toma-arrastre', marca: 'pulsa', mas: -0.8, dur: 9 },    // arrastrar la letra de arriba al centro y abajo (modo «Mover»)
};

const tomas = {};
const toma = (n) => tomas[n] ??= JSON.parse(fs.readFileSync(path.join(V, 'capturas', n + '.json'), 'utf8'));
const pedidos = process.argv.slice(2);
for (const [id, c] of Object.entries(CLIPS)) {
  if (pedidos.length && !pedidos.includes(id)) continue;
  const t = toma(c.toma);
  const base = c.marca === 'pulsa' ? t.cursor.find(p => p[3])[0] : t.marcas[c.marca];
  if (base == null) throw new Error(`${id}: la toma ${c.toma} no tiene la marca «${c.marca}»`);
  const ini = Math.max(0, base + c.mas), fin = ini + c.dur;
  const out = path.join(V, 'remotion', 'public', 'capturas', id + '.mp4');
  execFileSync(ff('ffmpeg'), ['-v', 'error', '-y', '-ss', ini.toFixed(3), '-t', c.dur.toFixed(3), '-i', path.join(V, 'capturas', t.archivo),
    '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', '30', out]);
  const r = (x) => +x.toFixed(3);
  const cursor = t.cursor.filter(p => p[0] >= ini - 0.2 && p[0] <= fin + 0.2).map(([s, x, y, b]) => [r(s - ini), x, y, b]);
  const marcas = Object.fromEntries(Object.entries(t.marcas).filter(([, s]) => s >= ini && s <= fin).map(([k, s]) => [k, r(s - ini)]));
  fs.writeFileSync(out.replace(/\.mp4$/, '.json'), JSON.stringify({ toma: c.toma, desde: r(ini), dur: c.dur, marcas, cursor }));
  console.log(`${id.padEnd(10)} ${c.toma} ${ini.toFixed(2)}-${fin.toFixed(2)} s · ${cursor.length} puntos del ratón · marcas ${Object.keys(marcas).join(',')}`);
}
