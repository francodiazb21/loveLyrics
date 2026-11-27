// Prueba sin grabar: abre la canción de demo con la letra en la página y dice si la extensión la reconoce y la sincroniza.
// node prueba.js [segundos]   (MODO=desktop para probar con el programa de escritorio; antes, preparar.ps1)
const { abrir, cancion, sleep } = require('./comun');
(async () => {
  const { ctx, page } = await abrir({ modo: process.env.MODO || 'page' });
  await cancion(page);
  for (let i = 0; i < 4; i++) {
    const info = await page.evaluate(() => {
      const host = document.querySelector("lovelyrics-overlay");
      const v = document.querySelector('video');
      return { t: v && +v.currentTime.toFixed(1), panel: !!host, visible: !!host?.hasAttribute("data-visible"),
        titulo: document.querySelector("ytd-watch-metadata h1")?.textContent };
    });
    console.log(JSON.stringify(info));
    await sleep(3000);
  }
  await page.screenshot({ path: require('path').join(__dirname, '..', '..', 'revision', 'prueba-demo.png') });
  await sleep((+process.argv[2] || 0) * 1000);
  await ctx.close();
})().catch(e => { console.error(e); process.exit(1); });
