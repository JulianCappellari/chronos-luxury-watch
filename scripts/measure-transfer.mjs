// Encoded (on-the-wire) transfer at load, +3.5s and after a full scroll-through. URL env, default http://localhost:4319/
import { chromium } from '@playwright/test';
const URL = process.env.URL ?? 'http://localhost:4319/';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const out = {};
for (const [n, vp, d] of [['mobile-390', { width: 390, height: 844 }, 2], ['desktop-1440', { width: 1440, height: 900 }, 1]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: d });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');
  const sizes = new Map();
  cdp.on('Network.loadingFinished', (e) => sizes.set(e.requestId, e.encodedDataLength));
  const sum = () => [...sizes.values()].reduce((a, b) => a + b, 0) / 1024;
  await p.goto(URL, { waitUntil: 'load' });
  const atLoad = sum();
  await p.waitForTimeout(3500);
  const settled = sum();
  const total = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < total; y += 400) { await p.evaluate((yy) => scrollTo(0, yy), y); await p.waitForTimeout(90); }
  await p.waitForTimeout(2500);
  out[n] = { atLoadKB: +atLoad.toFixed(0), after3_5sKB: +settled.toFixed(0), afterFullScrollKB: +sum().toFixed(0) };
  await ctx.close();
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
