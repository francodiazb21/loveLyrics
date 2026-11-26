// Parser de LRC y estimación de tiempos para letras sin sincronizar.
globalThis.LL = globalThis.LL || {};

LL.parseLRC = function (lrc) {
  const out = [];
  let offset = 0;
  const TS = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
  for (const rawLine of lrc.split(/\r?\n/)) {
    const off = rawLine.match(/^\[offset:\s*([+-]?\d+)\]/i);
    if (off) { offset = Number(off[1]) / 1000; continue; }
    const times = [];
    let m, last = 0;
    TS.lastIndex = 0;
    while ((m = TS.exec(rawLine)) && m.index === last) {
      const frac = m[3] ? Number(m[3]) / 10 ** m[3].length : 0;
      times.push(Number(m[1]) * 60 + Number(m[2]) + frac);
      last = TS.lastIndex;
    }
    if (!times.length) continue;
    const text = rawLine.slice(last).replace(/<\d+:\d+(?:\.\d+)?>/g, '').trim();
    for (const t of times) out.push({ t: Math.max(0, t - offset), text: text || '♪' });
  }
  out.sort((a, b) => a.t - b.t);
  return out;
};

// Reparte las frases de una letra sin tiempos a lo largo de la duración (aproximado).
LL.estimatePlain = function (plain, duration) {
  const lines = plain.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (!lines.length) return [];
  const dur = duration && isFinite(duration) ? duration : 200;
  const start = dur * 0.08, end = dur * 0.95;
  const step = (end - start) / lines.length;
  return lines.map((text, i) => ({ t: start + i * step, text }));
};

// Índice de la última frase cuyo tiempo es <= t (−1 si aún no empieza).
LL.lineAt = function (lines, t) {
  let lo = 0, hi = lines.length - 1, ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].t <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
};
