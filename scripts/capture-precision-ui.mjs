// Precision hierarchy check at 320, 390 and 1440: layer selection by click/tap and keyboard, focus, overflow, sizes.
// node scripts/capture-precision-ui.mjs <baseUrl> <outDir> <label>
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [base = 'http://localhost:4401', out = 'docs/visual-review/craft-precision', label = 'new'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const VPS = [['320', 320, 568, true], ['390', 390, 844, true], ['1440', 1440, 900, false]];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ args });
const report = {};
for (const [name, width, height, touch] of VPS) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage();
  await page.goto(base, { waitUntil: 'load' });
  await sleep(2000);
  await page.evaluate(() => { const p = document.getElementById('beyond-precision'); scrollTo(0, p.getBoundingClientRect().top + scrollY + 10); });
  await page.waitForSelector('.precision[data-canvas="on"]', { timeout: 20000 });
  await sleep(1200);
  const parts = page.locator('.precision__parts button');
  const reached = [];
  for (let i = 0; i < 6; i++) {
    // Raw pointer input at the button's centre: no scroll-into-view, so the pinned scene keeps its position.
    const box = await parts.nth(i).boundingBox();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
    await page.waitForFunction((i) => document.querySelector('.precision').dataset.stage === String(i), i, { timeout: 8000 });
    reached.push(i);
    if (i === 2 || i === 5) { await sleep(900); await page.screenshot({ path: join(out, `${label}-ui-${name}-layer${i + 1}.png`) }); }
  }
  // keyboard: focus the active chip and walk back with arrows
  await parts.nth(5).focus();
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => document.querySelector('.precision').dataset.stage === '3', null, { timeout: 8000 });
  await sleep(900);
  await page.screenshot({ path: join(out, `${label}-ui-${name}-focus.png`) });
  const m = await page.evaluate(() => {
    const doc = document.documentElement;
    const visible = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
    const sc = document.querySelector('.precision__stage');
    const items = [...sc.querySelectorAll('button, .precision__tag, .precision__legend, .precision__count, .precision__part-text, .precision__part-name, .precision__part-n')].filter(visible);
    const fs = items.map((e) => ({ c: e.className || e.tagName, px: parseFloat(getComputedStyle(e).fontSize) }));
    const targets = [...sc.querySelectorAll('button')].filter(visible).map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
    const stageRect = sc.getBoundingClientRect();
    const overflow = [...sc.querySelectorAll('*')].filter(visible).filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1 || r.bottom > stageRect.bottom + 1; }).map((e) => e.className || e.tagName).slice(0, 5);
    return { scrollW: doc.scrollWidth, innerW: innerWidth, minFont: Math.min(...fs.map((f) => f.px)), smallest: fs.sort((a, b) => a.px - b.px).slice(0, 3), minTarget: targets.reduce((a, t) => [Math.min(a[0], t[0]), Math.min(a[1], t[1])], [999, 999]), overflow, focus: document.activeElement?.getAttribute('aria-label') };
  });
  report[name] = { reached, ...m };
  await ctx.close();
}
await browser.close();
console.log(JSON.stringify(report, null, 1));
