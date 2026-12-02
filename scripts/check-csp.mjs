// Serves out/ with the generated CSP and walks the page: fails on any CSP violation or console error.
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const PORT = 4331;
const srv = spawn(process.execPath, ['scripts/serve-out.mjs'], { env: { ...process.env, PORT: String(PORT), CSP: '1' }, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const problems = [];
await page.addInitScript(() => {
  window.__csp = [];
  document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
});
page.on('console', (m) => m.type() === 'error' && !/GL Driver|GPU stall/.test(m.text()) && problems.push(m.text()));
page.on('pageerror', (e) => problems.push(String(e)));
const resp = await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
const header = resp.headers()['content-security-policy'];
if (!header) problems.push('CSP header missing');
await page.waitForTimeout(3000);
const total = await page.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < total; y += 800) { await page.evaluate((yy) => window.scrollTo(0, yy), y); await page.waitForTimeout(150); }
await page.locator('input[name="case"][value="champagne"]').check({ force: true }).catch(() => {});
await page.waitForTimeout(800);
const violations = await page.evaluate(() => window.__csp);
const engine = await page.evaluate(() => document.querySelector('.origin')?.dataset.engine);
console.log('engine:', engine, '| violations:', JSON.stringify(violations), '| other errors:', JSON.stringify(problems));
await browser.close();
srv.kill();
process.exit(violations.length || problems.length ? 1 : 0);
