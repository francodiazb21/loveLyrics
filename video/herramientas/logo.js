// Logo grande (640 px) con el mismo dibujo que tools/make-icons.js de loveLyrics (líneas 1-56 copiadas tal cual).
const src = require('fs').readFileSync(require('path').resolve(__dirname, '../../tools/make-icons.js'), 'utf8')
  .split('\n').slice(0, 56).join('\n');
const out = process.argv[2];
eval(src + `
const size = 640, ss = 3, buf = Buffer.alloc(size * size * 4);
for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
  const acc = [0, 0, 0, 0];
  for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
    const c = sample((px + (sx + 0.5) / ss) / size, (py + (sy + 0.5) / ss) / size);
    for (let k = 0; k < 3; k++) acc[k] += c[k] * c[3]; acc[3] += c[3];
  }
  const i = (py * size + px) * 4, a = acc[3];
  buf[i] = a ? acc[0] / a : 0; buf[i + 1] = a ? acc[1] / a : 0; buf[i + 2] = a ? acc[2] / a : 0; buf[i + 3] = a / (ss * ss);
}
fs.writeFileSync(out, png(size, buf));
console.log('logo', out);
`);
