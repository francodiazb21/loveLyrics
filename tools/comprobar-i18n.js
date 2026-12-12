// Comprueba las traducciones al inglés: textos usados sin traducir, traducciones que ya no se usan y huecos
// ({song}, {0}) que no coinciden. Sale con código 1 si falta algo. Uso: node tools/comprobar-i18n.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let problems = 0;
const fail = (msg) => { problems++; console.log('✗ ' + msg); };

const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
function check(name, used, dict) {
  for (const [text, where] of used) if (!Object.hasOwn(dict, text)) fail(`${where}: sin traducir: ${text}`);
  for (const [es, en] of Object.entries(dict)) {
    if (!used.has(es)) fail(`${name}: traducción sin usar: ${es}`);
    if (!en.trim()) fail(`${name}: traducción vacía: ${es}`);
    if (holes(es) !== holes(en)) fail(`${name}: huecos distintos: ${es} → ${en}`);
  }
  console.log(`${name}: ${used.size} textos usados, ${Object.keys(dict).length} traducidos`);
}

// ---------- extensión ----------
const ctx = { chrome: { i18n: { getUILanguage: () => 'es' } } };
vm.runInNewContext(read('src/content/i18n.js'), ctx);
const ext = new Map();
const literal = (s) => vm.runInNewContext(s);
for (const f of ['popup/popup.js', 'src/content/main.js', 'src/content/overlay.js']) {
  for (const m of read(f).matchAll(/\bt\(\s*('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")/g)) ext.set(literal(m[1]), f);
}
// textos que background.js manda como error y traduce el popup
for (const s of ['El programa de escritorio se cerró', 'Cerrado desde la bandeja']) {
  if (read('src/background.js').includes(`'${s}'`)) ext.set(s, 'src/background.js');
}
// textos fijos de popup.html: lo mismo que recorre LL.translatePage
const html = read('popup/popup.html').replace(/^[\s\S]*<body>/, '')
  .replace(/<script[\s\S]*?<\/script>/g, '').replace(/<(\w+)[^>]*translate="no"[^>]*>[^<]*<\/\1>/g, '<i></i>');
for (const m of html.matchAll(/>([^<]+)/g)) {
  const s = m[1].trim().replace(/\s+/g, ' ');
  if (/\p{L}|\d,\d/u.test(s)) ext.set(s, 'popup/popup.html');
}
for (const m of html.matchAll(/(?:title|placeholder)="([^"]+)"/g)) ext.set(m[1], 'popup/popup.html');
check('extensión', ext, ctx.LL.EN);

// ---------- programa de escritorio ----------
const cs = new Map();
for (const m of read('desktop/Program.cs').matchAll(/\bT\(\s*("(?:[^"\\\n]|\\.)*")/g)) cs.set(literal(m[1]), 'desktop/Program.cs');
const csDict = {};
for (const m of read('desktop/I18n.cs').matchAll(/\[("(?:[^"\\\n]|\\.)*")\]\s*=\s*("(?:[^"\\\n]|\\.)*")/g)) csDict[literal(m[1])] = literal(m[2]);
check('escritorio', cs, csDict);

// ---------- _locales (manifest.json) ----------
const es = JSON.parse(read('_locales/es/messages.json')), en = JSON.parse(read('_locales/en/messages.json'));
for (const m of read('manifest.json').matchAll(/__MSG_(\w+)__/g)) {
  if (!es[m[1]]?.message) fail(`_locales/es: falta ${m[1]}`);
  if (!en[m[1]]?.message) fail(`_locales/en: falta ${m[1]}`);
}

console.log(problems ? `${problems} problema(s)` : '✔ Todo traducido');
process.exitCode = problems ? 1 : 0;
