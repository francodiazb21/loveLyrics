// Genera icons/icon-{16,32,48,128}.png (corazón blanco con nota sobre degradado rosa) sin dependencias.
// Uso: node tools/make-icons.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))
  ]);
}

// Muestra un punto (u,v en 0..1): devuelve [r,g,b,a].
function sample(u, v) {
  // cuadrado redondeado
  const r = 0.22, dx = Math.max(Math.abs(u - 0.5) - (0.5 - r), 0), dy = Math.max(Math.abs(v - 0.5) - (0.5 - r), 0);
  if (dx * dx + dy * dy > r * r) return [0, 0, 0, 0];
  // degradado rosa → violeta
  const t = (u + v) / 2;
  const bg = [232 + (124 - 232) * t, 69 + (58 - 69) * t, 124 + (237 - 124) * t];
  // corazón: (x²+y²−1)³ − x²y³ ≤ 0
  const x = (u - 0.5) * 2.6, y = -(v - 0.53) * 2.6;
  const heart = (x * x + y * y - 1) ** 3 - x * x * y ** 3 <= 0;
  if (!heart) return [...bg, 255];
  // nota musical rosa dentro del corazón
  const head = ((u - 0.45) / 0.085) ** 2 + ((v - 0.62) / 0.065) ** 2 <= 1;
  const stem = u >= 0.505 && u <= 0.535 && v >= 0.36 && v <= 0.62;
  const flag = u >= 0.505 && u <= 0.6 && v >= 0.36 && v <= 0.42 && v - 0.36 <= (0.6 - u) * 0.9;
  if (head || stem || flag) return [...bg, 255];
  return [255, 255, 255, 255];
}

// .ico con imágenes BMP de 32 bits (BGRA de abajo arriba + máscara AND vacía), para el programa de escritorio.
function ico(images) {
  const frames = images.map(({ size, rgba }) => {
    const header = Buffer.alloc(40);
    header.writeUInt32LE(40, 0); header.writeInt32LE(size, 4); header.writeInt32LE(size * 2, 8);
    header.writeUInt16LE(1, 12); header.writeUInt16LE(32, 14);
    const px = Buffer.alloc(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const s = (y * size + x) * 4, d = ((size - 1 - y) * size + x) * 4;
      px[d] = rgba[s + 2]; px[d + 1] = rgba[s + 1]; px[d + 2] = rgba[s]; px[d + 3] = rgba[s + 3];
    }
    const mask = Buffer.alloc(Math.ceil(size / 32) * 4 * size);
    return { size, data: Buffer.concat([header, px, mask]) };
  });
  const dir = Buffer.alloc(6 + 16 * frames.length);
  dir.writeUInt16LE(0, 0); dir.writeUInt16LE(1, 2); dir.writeUInt16LE(frames.length, 4);
  let offset = dir.length;
  frames.forEach((f, i) => {
    const e = 6 + i * 16;
    dir[e] = f.size >= 256 ? 0 : f.size; dir[e + 1] = f.size >= 256 ? 0 : f.size;
    dir.writeUInt16LE(1, e + 4); dir.writeUInt16LE(32, e + 6);
    dir.writeUInt32LE(f.data.length, e + 8); dir.writeUInt32LE(offset, e + 12);
    offset += f.data.length;
  });
  return Buffer.concat([dir, ...frames.map((f) => f.data)]);
}

const out = path.join(__dirname, '..', 'icons');
fs.mkdirSync(out, { recursive: true });
const icoFrames = [];
for (const size of [16, 24, 32, 48, 128]) {
  const ss = 4, buf = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const acc = [0, 0, 0, 0];
    for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
      const c = sample((px + (sx + 0.5) / ss) / size, (py + (sy + 0.5) / ss) / size);
      acc[0] += c[0] * c[3]; acc[1] += c[1] * c[3]; acc[2] += c[2] * c[3]; acc[3] += c[3];
    }
    const i = (py * size + px) * 4, a = acc[3];
    buf[i] = a ? acc[0] / a : 0; buf[i + 1] = a ? acc[1] / a : 0; buf[i + 2] = a ? acc[2] / a : 0;
    buf[i + 3] = a / (ss * ss);
  }
  icoFrames.push({ size, rgba: buf });
  if (size === 24) continue; // solo para el .ico
  fs.writeFileSync(path.join(out, `icon-${size}.png`), png(size, buf));
  console.log('icons/icon-' + size + '.png');
}
fs.writeFileSync(path.join(__dirname, '..', 'desktop', 'icon.ico'), ico(icoFrames));
console.log('desktop/icon.ico');
