// Toma del arrastre: el programa de escritorio arranca en modo «Mover» (preparar.ps1 -Mover) y el ratón real lleva la letra
// arriba a la izquierda, abajo a la derecha y al centro, con el navegador minimizado y Paint en blanco delante.
//   node toma-arrastre.js  → capturas\toma-arrastre.mp4 + .json      (ENSAYO=1: sin grabar, fotos en cada marca)
const { abrir, cancion, grabar, raton, ps, sleep } = require('./comun');
// la letra ocupa ≈ x 210-1710, y 300-750 de la captura (desktop.json X=214 Y=1380 W=1000 H=300, ×1,5): se coge por el centro
const RECORRIDO = [[960, 525], [776, 250, 1400], [1166, 610, 1500], [960, 480, 1100]];
(async () => {
  let ctx;
  try {
    ps('preparar.ps1', '-Mover');
    ps('paint.ps1');
    ({ ctx } = await abrir({ modo: 'desktop' }));
    await cancion(ctx.pages()[0]);
    await ctx._ventana('minimized');
    raton([[1915, 520]], '-SinPulsar');
    await sleep(3000);
    await grabar('toma-arrastre', async (marca) => {
      await sleep(1500);
      marca('quieta');
      await sleep(1500);
      raton([[1915, 520], [960, 525, 700]], '-SinPulsar');
      marca('arrastre');
      raton(RECORRIDO);
      marca('suelta');
      raton([[960, 480], [1915, 520, 700]], '-SinPulsar');
      await sleep(2500);
    });
  } finally {
    if (ctx) await ctx.close().catch(() => {});
    ps('preparar.ps1', '-Deshacer');
  }
})().catch(e => { console.error(e); process.exit(1); });
