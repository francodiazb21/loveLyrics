// Toma del arrastre: el programa de escritorio arranca en modo «Mover» (preparar.ps1 -Mover) y el ratón real lleva la letra
// de arriba (donde la tiene el usuario) al centro y luego a una esquina de abajo, con el navegador minimizado y Paint en blanco delante.
//   node toma-arrastre.js  → capturas\toma-arrastre.mp4 + .json      (ENSAYO=1: sin grabar, fotos en cada marca)
const { abrir, cancion, grabar, raton, ps, sleep } = require('./comun');
// la letra del usuario ocupa ≈ x 540-1790, y 22-320 de la captura (su desktop.json X=543 Y=1102 W=834 H=198, ×1,5): se
// coge por el centro, se lleva al centro de la pantalla, se para un momento y se deja abajo a la izquierda
const COGE = [1165, 170];
const RECORRIDO = [COGE, [960, 540, 1400], [962, 541, 600], [700, 840, 1400]];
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
      raton([[1915, 520], [...COGE, 700]], '-SinPulsar');
      marca('arrastre');
      raton(RECORRIDO);
      marca('suelta');
      raton([[700, 840], [1915, 520, 700]], '-SinPulsar');
      await sleep(2500);
    });
  } finally {
    if (ctx) await ctx.close().catch(() => {});
    ps('preparar.ps1', '-Deshacer');
  }
})().catch(e => { console.error(e); process.exit(1); });
