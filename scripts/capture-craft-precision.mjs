// Captures the Craft → Precision passage. Usage:
//   node scripts/capture-craft-precision.mjs <baseUrl> <outDir> <label> [video]
// Stills at fixed offsets around the chapter boundary, desktop (1440x900) and mobile (390x844); optional wheel-scroll clip.
import { chromium } from '@playwright/test';
import { mkdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';

const [base = 'http://localhost:4400', out = 'docs/visual-review/craft-precision', label = 'base', video] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const VPS = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
// Offsets are measured in viewport heights from the top of #beyond-precision (negative = still inside Craft).
const OFFSETS = (process.env.OFFSETS ?? '-0.9,-0.5,-0.2,0,0.3,0.7,1.2').split(',').map(Number);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ args });
for (const [name, vp] of Object.entries(VPS)) {
  const ctx = await browser.newContext({
    viewport: vp, hasTouch: name === 'mobile', isMobile: name === 'mobile', deviceScaleFactor: 1,
    ...(video && name === 'desktop' ? { recordVideo: { dir: join(out, '_tmp'), size: vp } } : {}),
  });
  const page = await ctx.newPage();
  await page.goto(base, { waitUntil: 'load' });
  await sleep(2500);
  const geo = await page.evaluate(() => {
    const p = document.getElementById('beyond-precision');
    return { top: p.getBoundingClientRect().top + scrollY, h: innerHeight };
  });
  if (!video) {
    for (const o of OFFSETS) {
      const y = Math.round(geo.top + o * geo.h);
      await page.evaluate((y) => window.scrollTo(0, y), y);
      await sleep(1600);
      await page.screenshot({ path: join(out, `${label}-${name}-${String(o).replace('-', 'm')}.png`) });
    }
  } else if (name === 'desktop') {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(geo.top - 1.6 * geo.h));
    await sleep(1500);
    // real wheel scroll, 40 px steps ≈ a trackpad flick, across the whole passage
    const total = Math.round(3.4 * geo.h);
    for (let d = 0; d < total; d += 40) { await page.mouse.wheel(0, 40); await sleep(16); }
    await sleep(1500);
  }
  const v = page.video();
  await ctx.close();
  if (v && name === 'desktop') renameSync(await v.path(), join(out, `${label}-scroll.webm`));
}
await browser.close();
