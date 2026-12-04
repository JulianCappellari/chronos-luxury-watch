// Real-size capture of the Heart macro at 1440x900. node scripts/capture-macro.mjs <baseUrl> <out.png>
import { chromium } from '@playwright/test';
const [base, out] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage();
await page.goto(base, { waitUntil: 'load' });
await page.waitForTimeout(1500);
await page.evaluate(() => document.getElementById('heart-of-time').scrollIntoView());
await page.waitForTimeout(1500);
const img = page.locator('img.heart__poster, .heart__poster img').first();
await img.scrollIntoViewIfNeeded();
await page.waitForTimeout(800);
await img.screenshot({ path: out });
console.log(await img.evaluate((i) => `${i.clientWidth}x${i.clientHeight} natural ${i.naturalWidth}x${i.naturalHeight} src ${i.currentSrc}`));
await b.close();
