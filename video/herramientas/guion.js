// Copia la tabla del guion de la tarjeta nyje7q del planificador tal cual a remotion\src\guion.json (conserva la voz ya
// hecha —vozSeg, palabras, origen y, en las escenas a cámara, camara, camSeg y dicho— si su voz y su toma no cambiaron;
// si cambiaron, hay que volver a pasar voz-franco.py). La columna «adjuntos» (tomas a cámara del usuario) va en adjuntos.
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
    recurso: r.cells.recurso || '', anim: r.cells.anim || '', notas: r.cells.notas || '', adjuntos: r.cells.columna_11 || '' };
  const v = viejo.escenas.find(x => x.escena === e.escena && x.voz === e.voz && (x.adjuntos || '') === e.adjuntos);
  if (v?.vozSeg) for (const k of ['origen', 'vozSeg', 'palabras', 'camara', 'camSeg', 'dicho']) if (v[k] != null) e[k] = v[k];
  return e;
});
fs.writeFileSync(OUT, JSON.stringify({ proyecto: 'loveLyrics', fps: 30, trans: 8, voz: viejo.voz, escenas: filas }, null, 2));
const sinVoz = filas.filter(f => !f.vozSeg).map(f => f.escena);
console.log(filas.length, 'escenas', filas.reduce((a, f) => a + f.dur, 0), 's', sinVoz.length ? '· falta la voz de ' + sinVoz.join(', ') + ' (voz-franco.py)' : '');
