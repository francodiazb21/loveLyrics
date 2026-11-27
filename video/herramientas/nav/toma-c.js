// Toma corta para la escena 6: panel de la letra en una esquina mientras el vídeo sigue.
const { abrir, youtube, sleep, mark } = require('./comun');
(async () => {
  const { ctx, page } = await abrir();
  await ctx._sw.evaluate(() => chrome.storage.sync.set({ posX: 0.72, posY: 0.74, fontSize: 32, context: 1 }));
  mark('abierto');
  await youtube(page, 'https://www.youtube.com/watch?v=kJQP7kiw5Fk');
  const h1 = page.locator('ytd-watch-metadata h1').first();
  await h1.click({ timeout: 5000 }).catch(() => {});
  const bb = await h1.boundingBox().catch(() => null);
  await page.mouse.move(bb ? bb.x + bb.width + 200 : 600, bb ? bb.y + 10 : 650);
  mark('video');
  await sleep(10000);
  mark('C-esquina');
  await sleep(14000);
  mark('fin');
  await ctx._sw.evaluate(() => chrome.storage.sync.set({ posX: 0.5, posY: 0.52, fontSize: 44, context: 2 }));
  await ctx.close();
})().catch(e => { console.error(e); process.exit(1); });
