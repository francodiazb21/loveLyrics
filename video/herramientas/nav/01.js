const s = await ctx.newCDPSession(page);
const { windowId, bounds } = await s.send('Browser.getWindowForTarget');
await s.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'maximized' } });
await page.goto('https://www.youtube.com/watch?v=kJQP7kiw5Fk', { waitUntil: 'domcontentloaded' });
await sleep(4000);
const b = page.locator('button:has-text("Aceptar todo"), button:has-text("Accept all")');
if (await b.count()) await b.first().click();
return { bounds, title: await page.title(), url: page.url() };
