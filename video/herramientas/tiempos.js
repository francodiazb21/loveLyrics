// Inicio, fin y mitad (en fotogramas) de cada escena en el vídeo final, con las mismas reglas que remotion\src\Video.tsx:
// escena = max(voz + pad, 1,5 s); las que no entran con «corte» se solapan `trans` fotogramas con la anterior.
//   node tiempos.js [guion.json] [json] [ids=1,5,10] [pad=0.35]
const path = require('path');
const g = require(process.argv[2] && process.argv[2] !== '-' ? path.resolve(process.argv[2]) : path.resolve(__dirname, '../remotion/src/guion.json'));
const FPS = 30, TRANS = g.trans ?? 8;
const ids = process.argv[4] ? process.argv[4].split(',').map(Number) : null;
const pad = process.argv[5] ? +process.argv[5] : 0.35;
const escenas = ids ? ids.map(i => g.escenas.find(e => e.escena === i)) : g.escenas;
let t = 0; const out = [];
escenas.forEach((e, i) => {
  const fr = Math.round(Math.max(e.vozSeg + pad, 1.5) * FPS);
  if (i > 0 && e.anim !== 'corte') t -= TRANS;
  out.push({ escena: e.escena, ini: t, fin: t + fr, mitad: t + Math.round(fr / 2), voz: e.voz, palabras: e.palabras || [] });
  t += fr;
});
if (process.argv[3] === 'json') console.log(JSON.stringify({ total: t, escenas: out }));
else { out.forEach(o => console.log(o.escena, o.ini, o.fin, o.mitad)); console.log('total', t, (t / FPS).toFixed(2) + ' s'); }
module.exports = { FPS };
