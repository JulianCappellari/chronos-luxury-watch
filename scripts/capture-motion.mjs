// Captures scroll-pinned scene frames at 0 / 50 / 100 % (plus extra stops) for desktop and mobile.
// Usage: node scripts/capture-motion.mjs [outDir=docs/visual-review/motion] [baseUrl=http://localhost:4317/]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] ?? 'docs/visual-review/motion';
const url = process.argv[3] ?? 'http://localhost:4317/';
const PROFILES = [
  { name: 'desktop', viewport: { width: 1440, height: 900 }, dpr: 1 },
  { name: 'mobile', viewport: { width: 390, height: 844 }, dpr: 2, hasTouch: true },
];
const STOPS = [0, 0.25, 0.5, 0.75, 1];

const browser = await chromium.launch();
for (const prof of PROFILES) {
  const ctx = await browser.newContext({ viewport: prof.viewport, deviceScaleFactor: prof.dpr, hasTouch: prof.hasTouch });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(3500); // ignition + GSAP lazy load + refresh
  await page.evaluate(() => window.scrollTo(0, 0));

  const spacers = await page.evaluate(() =>
    [...document.querySelectorAll('section[data-motion="on"]')].map((s) => {
      const pin = s.querySelector('.precision__pin') ?? s; // precision sticks inside a wrapper, the rest in the section
      const r = pin.getBoundingClientRect();
      return { id: s.id, top: r.top + scrollY, height: r.height };
    }),
  );
  console.log(prof.name, 'sticky scenes:', JSON.stringify(spacers));
  const dir = `${out}/${prof.name}`;
  mkdirSync(dir, { recursive: true });
  const vh = prof.viewport.height;
  for (const sp of spacers) {
    const span = Math.max(1, sp.height - vh);
    for (const s of STOPS) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(sp.top + span * s));
      await page.waitForTimeout(900); // scrub smoothing + station transitions
      await page.screenshot({ path: `${dir}/${sp.id}-${String(Math.round(s * 100)).padStart(3, '0')}.png` });
    }
  }
  console.log(prof.name, 'console errors:', JSON.stringify(errors));
  await ctx.close();
}
await browser.close();
