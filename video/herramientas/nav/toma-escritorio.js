// Toma de la letra sobre el escritorio (programa de Windows de loveLyrics) en la Kamvas 13:
// primero sobre el vídeo del navegador, luego con el navegador minimizado y Paint delante.
// Con MOVER=1 el programa arranca en «mover» y el ratón arrastra la letra (escena 7).
process.env.MODO = 'desktop';
const { abrir, youtube, sleep, mark } = require('./comun');
const { execFileSync } = require('child_process');
const path = require('path');
const raton = pts => execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
  path.join(__dirname, '..', 'raton.ps1'), pts], { stdio: 'inherit' });
(async () => {
  const { ctx, page } = await abrir();
  mark('abierto');
  await youtube(page, 'https://www.youtube.com/watch?v=kJQP7kiw5Fk');
  const h1 = page.locator('ytd-watch-metadata h1').first();
  await h1.click({ timeout: 5000 }).catch(() => {});
  const bb = await h1.boundingBox().catch(() => null);
  await page.mouse.move(bb ? bb.x + bb.width + 200 : 600, bb ? bb.y + 10 : 650);
  await page.evaluate(() => { const v = document.querySelector('video'); if (v) v.currentTime = 30; }); // donde empieza a cantar
  mark('video');
  const s = await ctx.newCDPSession(page);
  const { windowId } = await s.send('Browser.getWindowForTarget');
  if (!process.env.MOVER) {
    await sleep(14000);
    mark('A-sobre-video');
    await sleep(2000);
  } else await sleep(9000);
  await s.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'minimized' } });
  await sleep(1500);
  mark('B-minimizado');                      // Paint delante, la letra sigue encima
  if (!process.env.MOVER) await sleep(13000);
  else {
    // la letra (≈1500x450 físicos en 214,1380) → arriba a la izquierda → abajo a la derecha → centro
    await sleep(2500);
    mark('C-arrastre');
    raton('964,1605;780,1330@1400;1170,1690@1500;964,1560@1100');
    mark('C-suelta');
    await sleep(3000);
  }
  mark('fin');
  await ctx.close();
})().catch(e => { console.error(e); process.exit(1); });
