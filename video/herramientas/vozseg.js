const fs = require('fs');
const f = process.argv[2];
const g = JSON.parse(fs.readFileSync(f, 'utf8'));
const seg = { 1: 3.072, 2: 4.296, 3: 4.656, 4: 3.816, 5: 4.608, 6: 5.64, 7: 5.808, 8: 5.736, 9: 4.776, 10: 3.336 };
g.escenas.forEach(e => { e.vozSeg = seg[e.escena]; });
fs.writeFileSync(f, JSON.stringify(g, null, 2));
console.log(g.escenas.map(e => e.escena + ':' + e.dur + '/' + e.vozSeg).join(' '));
