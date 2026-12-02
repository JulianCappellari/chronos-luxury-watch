// G-HERO capture: deterministic shader frames via window.__chronosHero.setTime (page opened with ?lab=1)
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] ?? 'docs/visual-review/g-hero';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const dpr of [1, 2]) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errs.push(m.text()));
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto('http://localhost:4317/?lab=1');
  await page.waitForFunction(() => window.__chronosHero, null, { timeout: 15000 }).catch(() => console.log('hook missing; engine=', ''));
  const info = await page.evaluate(() => ({ engine: document.querySelector('.origin')?.dataset.engine, ready: document.querySelector('.origin')?.dataset.shaderReady, fb: document.documentElement.dataset.heroFallback }));
  console.log('dpr', dpr, JSON.stringify(info));
  for (const t of (process.env.TIMES ?? "0,0.6,1.1,1.7,2.4").split(",").map(Number)) {
    await page.evaluate((s) => window.__chronosHero?.setTime(s), t);
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${out}/t${String(t).replace('.', '_')}-dpr${dpr}.png` });
  }
  console.log('dpr', dpr, 'console:', JSON.stringify(errs.slice(0, 5)));
  await ctx.close();
}
await browser.close();
