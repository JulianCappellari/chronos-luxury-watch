// Viewport matrix: first screen (after ignition) + each chapter's pinned mid-state at 7 widths. node scripts/matrix.mjs [outDir]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] ?? 'docs/visual-review/f6-01';
mkdirSync(out, { recursive: true });
const sizes = [[375, 667], [390, 844], [768, 1024], [1024, 768], [1440, 900], [1920, 1080], [2560, 1440]];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [w, h] of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  await page.goto('http://localhost:4317/');
  await page.waitForTimeout(4200);
  await page.screenshot({ path: `${out}/${w}-hero.png` });
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
  const spacers = await page.evaluate(() => [...document.querySelectorAll('section[data-motion="on"]')].map((s) => { const p = s.querySelector('.precision__pin') ?? s; return { id: s.id, top: p.getBoundingClientRect().top + scrollY, h: p.offsetHeight }; }));
  for (const s of spacers.filter((x) => /heart|crafted|precision|final/.test(x.id))) {
    await page.evaluate((y) => scrollTo(0, y), s.top + (s.h - h) * 0.55);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/${w}-${s.id}.png` });
  }
  await page.evaluate(() => document.getElementById('make-time-yours').scrollIntoView());
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/${w}-configurator.png` });
  console.log(w, 'overflow', o.sw > o.iw ? 'YES' : 'no', `(${o.sw}/${o.iw})`);
  await ctx.close();
}
await browser.close();
