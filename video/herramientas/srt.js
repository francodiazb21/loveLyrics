// Subtítulos .srt con los tiempos reales de cada palabra (edge-tts, en guion.json) y las reglas de tiempo de Video.tsx:
// frases de hasta 42 caracteres, cortadas también en los signos de puntuación.
//   node srt.js salida.srt [ids=1,5,10] [pad=0.15]
const fs = require('fs'), { execFileSync } = require('child_process'), path = require('path');
const salida = process.argv[2] || path.resolve(__dirname, '../salida/loveLyrics-video.srt');
const extra = process.argv.slice(3);
const t = JSON.parse(execFileSync('node', [path.join(__dirname, 'tiempos.js'), '-', 'json', ...extra], { encoding: 'utf8' }));
const FPS = 30, MAX = 42;
const ts = s => { const ms = Math.round(s * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60,
  ss = Math.floor(ms / 1000) % 60, r = ms % 1000; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')},${String(r).padStart(3, '0')}`; };
let n = 0, srt = '';
for (const e of t.escenas) {
  const ini = e.ini / FPS, grupos = [];
  for (const p of e.palabras) {
    const g = grupos[grupos.length - 1];
    if (!g || g.map(x => x.w).join(' ').length + p.w.length + 1 > MAX || /[.:;…?!]$/.test(g[g.length - 1].w)) grupos.push([p]); else g.push(p);
  }
  grupos.forEach((g, i) => {
    const a = ini + g[0].t, ult = g[g.length - 1];
    const z = Math.min(ini + ult.t + ult.d + 0.25, grupos[i + 1] ? ini + grupos[i + 1][0].t : e.fin / FPS);
    srt += `${++n}\n${ts(a)} --> ${ts(z)}\n${g.map(x => x.w).join(' ')}\n\n`;
  });
}
fs.writeFileSync(salida, '﻿' + srt);
console.log(n, 'subtítulos →', salida);
