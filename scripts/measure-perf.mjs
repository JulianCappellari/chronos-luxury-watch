// Measures transfer sizes, CLS and scroll frame cadence on the built site (3 runs, median). Software GL: FPS numbers are NOT representative of GPUs.
import { chromium } from '@playwright/test';
const URL = process.env.URL ?? 'http://localhost:4317/';
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const results = {};
for (const [name, vp] of [['desktop-1440', { width: 1440, height: 900 }], ['mobile-390', { width: 390, height: 844 }]]) {
  const runs = [];
  for (let i = 0; i < 3; i++) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: name.startsWith('mobile') ? 2 : 1 });
    const page = await ctx.newPage();
    let bytes = 0;
    page.on('response', async (r) => { try { const b = await r.body(); bytes += b.length; } catch {} });
    await page.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForTimeout(3500);
    const aboveFold = bytes;
    // full scroll-through with frame-time sampling
    const frames = await page.evaluate(async () => {
      const ft = []; let last = performance.now(); let run = true;
      const loop = (t) => { ft.push(t - last); last = t; if (run) requestAnimationFrame(loop); }; requestAnimationFrame(loop);
      const total = document.documentElement.scrollHeight - innerHeight;
      for (let y = 0; y <= total; y += 40) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 16)); }
      run = false; return ft.slice(5);
    });
    await page.waitForTimeout(1200);
    const sorted = [...frames].sort((a, b) => a - b);
    runs.push({ aboveFoldKB: aboveFold / 1024, totalKB: bytes / 1024, cls: await page.evaluate(() => window.__cls), p50ms: sorted[Math.floor(sorted.length / 2)], p95ms: sorted[Math.floor(sorted.length * 0.95)], over50: frames.filter((f) => f > 50).length, n: frames.length });
    await ctx.close();
  }
  results[name] = Object.fromEntries(Object.keys(runs[0]).map((k) => [k, +med(runs.map((r) => r[k])).toFixed(3)]));
}
console.log(JSON.stringify(results, null, 1));
await browser.close();
