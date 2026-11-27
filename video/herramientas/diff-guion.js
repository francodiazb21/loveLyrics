// Compara la tabla actual de la tarjeta nyje7q con video\remotion\src\guion.json
const fs = require('fs');
const path = require('path');
const p = JSON.parse(fs.readFileSync(process.argv[2] || path.resolve(__dirname, '../../../CEREBRO/Diseno/plan.json'), 'utf8'));
const g = JSON.parse(fs.readFileSync(process.argv[3] || path.resolve(__dirname, '../remotion/src/guion.json'), 'utf8'));
let card = null;
(function walk(n) { if (!n || card) return; if (n.id === 'nyje7q') card = n; (n.children || []).forEach(walk); })(p.root);
const filas = card.table.rows.filter(r => r.cells.texto || r.cells.voz);
console.log('filas tabla:', filas.length, '| escenas json:', g.escenas.length, '| estado tarjeta:', card.status);
console.log('columnas:', card.table.columns.map(c => c.id).join(','));
const campos = ['escena', 'dur', 'visual', 'texto', 'voz', 'recurso', 'anim', 'notas'];
filas.forEach((r, i) => {
  const e = g.escenas[i] || {};
  const d = campos.filter(k => String(r.cells[k] ?? '') !== String(e[k] ?? ''));
  if (d.length) {
    console.log(`\n== fila ${i + 1} (${r.id}) estado=${r.cells.estado || ''}`);
    d.forEach(k => console.log(`  ${k}:\n    ANTES: ${e[k]}\n    AHORA: ${r.cells[k]}`));
  }
});
for (let i = filas.length; i < g.escenas.length; i++) console.log('\n== escena', i + 1, 'ya no está en la tabla');
// cambios en hijas de la tarjeta (por si hay concepto de referencia nuevo, preguntas...)
console.log('\nhijas:', card.children.map(c => c.id + ' [' + c.status + '] ' + c.title).join(' | '));
if (card.qa) console.log('qa:', JSON.stringify(card.qa));
