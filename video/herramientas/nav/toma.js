// Toma completa para el vídeo (OBS graba la Kamvas 13 mientras corre). Imprime marcas con la hora para cortar.
const { abrir, youtube, sleep, mark } = require('./comun');
const URL = process.argv[2] || 'https://www.youtube.com/watch?v=kJQP7kiw5Fk';
(async () => {
  const { ctx, page } = await abrir();
  mark('abierto');
  await youtube(page, URL);
  mark('video');
  // foco en la página (sin la dirección seleccionada) y el ratón sobre el título, fuera del reproductor
  const h1 = page.locator('ytd-watch-metadata h1').first();
  await h1.click({ timeout: 5000 }).catch(() => {});
  const bb = await h1.boundingBox().catch(() => null);
  await page.mouse.move(bb ? bb.x + bb.width + 200 : 600, bb ? bb.y + 10 : 650);
  await sleep(12000);
  mark('A-letra');                          // letra en la página, cantando
  await sleep(22000);
  mark('B-popup');                          // ventana del icono: canción detectada
  await ctx._sw.evaluate(() => chrome.action.openPopup()).catch(e => mark('openPopup falló: ' + e.message));
  await sleep(9000);
  for (const p of ctx.pages()) if (p.url().includes('popup.html')) await p.close();
  await page.bringToFront();
  await sleep(1500);
  // panel en una esquina (la misma posición que deja arrastrarlo con ⠿⠿), más pequeño
  await ctx._sw.evaluate(() => chrome.storage.sync.set({ posX: 0.7, posY: 0.74, fontSize: 30, context: 1 }));
  await sleep(1500);
  mark('C-esquina');
  await sleep(11000);
  await ctx._sw.evaluate(() => chrome.storage.sync.set({ posX: 0.5, posY: 0.52, fontSize: 44, context: 2 }));
  await sleep(1500);
  mark('D-pestanas');                       // «antes»: otras pestañas y buscar la letra
  const t2 = await ctx.newPage();
  await t2.goto('https://duckduckgo.com/?kl=es-es', { waitUntil: 'domcontentloaded' });
  const t3 = await ctx.newPage();
  await t3.goto('https://duckduckgo.com/?kl=es-es', { waitUntil: 'domcontentloaded' });
  await sleep(1500);
  const box = t3.locator('input[name="q"], textarea[name="q"]').first();
  await box.click();
  mark('D-escribe');
  await box.pressSequentially('letra de despacito', { delay: 140 });
  await sleep(800);
  await t3.keyboard.press('Enter');
  await sleep(6000);
  mark('fin');
  await ctx.close();
})().catch(e => { console.error(e); process.exit(1); });
