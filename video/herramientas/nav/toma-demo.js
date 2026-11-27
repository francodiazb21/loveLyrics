// Toma principal del vídeo (OBS graba la Kamvas 13): la letra del programa de escritorio sobre la canción de demo, clic real
// en el icono (ventana del complemento), pestañas buscando la letra («antes»), navegador minimizado con Paint delante, la
// letra que se apaga y vuelve de golpe (gancho) y el ratón sobre el navegador en la barra de tareas.
//   node toma-demo.js            graba → capturas\toma-demo.mp4 + .json (marcas y ratón)
//   ENSAYO=1 node toma-demo.js   no graba: fotos de OBS en cada marca (video\revision\ensayo-toma-demo-*.png)
// Coordenadas de la captura (1920x1080); si cambian la barra del navegador o la de tareas: ICONO=x,y  TAREAS=x,y
const { abrir, cancion, grabar, raton, ps, sleep } = require('./comun');
const xy = (v, d) => (v ? v.split(',').map(Number) : d);
const ICONO = xy(process.env.ICONO, [1696, 93]);     // icono de loveLyrics fijado en la barra del navegador
const TAREAS = xy(process.env.TAREAS, [1260, 1044]); // botón del navegador en la barra de tareas
const APARTE = [1915, 520];                          // ratón aparcado en el borde derecho
(async () => {
  let ctx;
  try {
    ps('preparar.ps1');                                // desktop.json en la Kamvas + claves de native messaging (con copia)
    ps('paint.ps1');                                   // Paint en blanco maximizado en la Kamvas (queda detrás del navegador)
    ({ ctx } = await abrir({ modo: 'desktop' }));
    const page = ctx.pages()[0];
    await cancion(page);
    raton([APARTE], '-SinPulsar');
    await sleep(3000);
    await grabar('toma-demo', async (marca) => {
      await sleep(1000);
      marca('video');                                  // letra sobre el vídeo
      await sleep(9000);
      marca('icono');
      raton([APARTE, [...ICONO, 900]], '-Clic');
      marca('clic');                                   // ventana del complemento: canción reconocida
      await sleep(6000);
      raton([ICONO, [1700, 640, 500]], '-Clic');       // clic fuera: se cierra
      raton([[1700, 640], [...APARTE, 400]], '-SinPulsar');
      await sleep(1000);
      marca('pestanas');                               // «antes»: otra pestaña y buscar la letra
      const t2 = await ctx.newPage();
      await t2.goto('https://duckduckgo.com/?kl=es-es', { waitUntil: 'domcontentloaded' }).catch(() => {});
      const t3 = await ctx.newPage();
      await t3.goto('https://duckduckgo.com/?kl=es-es', { waitUntil: 'domcontentloaded' }).catch(() => {});
      await sleep(1200);
      const box = t3.locator('input[name="q"], textarea[name="q"]').first();
      await box.click().catch(() => {});
      marca('escribe');
      await box.pressSequentially('letra brilla en la pantalla', { delay: 110 }).catch(() => {});
      await sleep(600);
      await t3.keyboard.press('Enter').catch(() => {});
      await sleep(3500);
      marca('pestanas-fin');
      await t3.close(); await t2.close();
      await page.bringToFront();
      await sleep(2000);
      marca('minimizar');
      await ctx._ventana('minimized');                 // la letra sigue encima de Paint
      await sleep(5000);
      marca('apagar');
      await ctx._sw.evaluate(() => chrome.storage.sync.set({ enabled: false }));
      await sleep(2500);
      marca('gancho');                                 // la letra aparece de golpe sobre Paint
      await ctx._sw.evaluate(() => chrome.storage.sync.set({ enabled: true }));
      await sleep(7000);
      marca('tareas');
      raton([APARTE, [...TAREAS, 1100]], '-SinPulsar');
      await sleep(3500);
      raton([TAREAS, [...APARTE, 600]], '-SinPulsar');
    });
  } finally {
    if (ctx) await ctx.close().catch(() => {});
    ps('preparar.ps1', '-Deshacer');                   // restaura desktop.json, quita las claves y cierra Paint
  }
})().catch(e => { console.error(e); process.exit(1); });
