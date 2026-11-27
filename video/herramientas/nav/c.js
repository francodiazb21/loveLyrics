// node c.js archivo.js  → lo manda al servidor y espera la respuesta
const fs = require('fs'), path = require('path');
const CMD = path.join(__dirname, 'cmd');
const src = fs.readFileSync(process.argv[2], 'utf8');
const name = Date.now() + '';
fs.writeFileSync(path.join(CMD, name + '.tmp'), src);
fs.renameSync(path.join(CMD, name + '.tmp'), path.join(CMD, name + '.js'));
const out = path.join(CMD, name + '.out');
const t0 = Date.now();
(function wait() {
  if (fs.existsSync(out)) { console.log(fs.readFileSync(out, 'utf8')); fs.unlinkSync(out); return; }
  if (Date.now() - t0 > 590000) { console.log('TIMEOUT'); return; }
  setTimeout(wait, 200);
})();
