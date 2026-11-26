// Calcula el ID de la extensión a partir de la clave pública de manifest.json ("key").
// Con --new genera una clave nueva (cambia el ID: el programa de escritorio hay que reinstalarlo).
// Uso: node tools/extension-key.js [--new]
const { generateKeyPairSync, createHash } = require('crypto');
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'manifest.json');
const m = JSON.parse(fs.readFileSync(file, 'utf8'));
if (process.argv.includes('--new') || !m.key) {
  const { publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  m.key = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
  fs.writeFileSync(file, JSON.stringify(m, null, 2) + '\n');
}
const der = Buffer.from(m.key, 'base64');
const id = createHash('sha256').update(der).digest('hex').slice(0, 32)
  .split('').map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');
console.log(id);
