// Copia la tabla del guion de la tarjeta nyje7q del planificador tal cual a remotion\src\guion.json (conserva vozSeg y
// palabras si la voz de esa escena no cambió; si cambió, hay que volver a pasar voz.py).
//   node guion.js [plan.json] [guion.json]
const fs = require('fs'), path = require('path');
const PLAN = process.argv[2] || path.resolve(__dirname, '../../../CEREBRO/Diseno/plan.json');
const OUT = process.argv[3] || path.resolve(__dirname, '../remotion/src/guion.json');
const TARJETA = 'nyje7q';
const p = JSON.parse(fs.readFileSync(PLAN, 'utf8'));
let card = null;
(function walk(n) { if (!n || card) return; if (n.id === TARJETA) card = n; (n.children || []).forEach(walk); })(p.root);
if (!card) throw new Error('No está la tarjeta ' + TARJETA);
const viejo = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { escenas: [] };
const filas = card.table.rows.filter(r => (r.cells.texto || r.cells.voz)).map(r => {
  const e = { escena: +r.cells.escena, dur: +r.cells.dur, visual: r.cells.visual || '', texto: r.cells.texto || '', voz: r.cells.voz || '',
    recurso: r.cells.recurso || '', anim: r.cells.anim || '', notas: r.cells.notas || '' };
  const v = viejo.escenas.find(x => x.escena === e.escena && x.voz === e.voz);
  if (v?.vozSeg) { e.vozSeg = v.vozSeg; e.palabras = v.palabras; }
  return e;
});
fs.writeFileSync(OUT, JSON.stringify({ proyecto: 'loveLyrics', fps: 30, trans: 8, escenas: filas }, null, 2));
const sinVoz = filas.filter(f => !f.vozSeg).map(f => f.escena);
console.log(filas.length, 'escenas', filas.reduce((a, f) => a + f.dur, 0), 's', sinVoz.length ? '· falta la voz de ' + sinVoz.join(', ') + ' (voz.py)' : '');
