// Quick visual capture helper: node scripts/shot.mjs <outDir> <width> <height> [mode=full|reduced|nojs] [dpr]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const [outDir, w = '1440', h = '900', mode = 'full', dpr = '1'] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: +w, height: +h },
  deviceScaleFactor: +dpr,
  reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference',
  javaScriptEnabled: mode !== 'nojs',
});
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(process.env.URL ?? 'http://localhost:4317/', { waitUntil: 'load' });
await page.waitForTimeout(3500);
const ids = ['the-origin', 'heart-of-time', 'crafted-to-perfection', 'beyond-precision', 'make-time-yours', 'final-moment'];
if (mode === 'nojs' || mode === 'reduced') {
  for (const id of ids) {
    await page.locator('#' + id).scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    await page.locator('#' + id).screenshot({ path: `${outDir}/${id}.png` });
  }
} else {
  await page.screenshot({ path: `${outDir}/00-hero.png` });
}
console.log('errors:', JSON.stringify(errors));
await browser.close();
