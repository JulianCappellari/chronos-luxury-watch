// Measures gzipped first-load JS/CSS/HTML referenced by out/index.html against budgets.json. Exit 1 on overrun.
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const OUT = process.env.OUT_DIR ?? 'out';
const budgets = JSON.parse(readFileSync('budgets.json', 'utf8'));
const htmlPath = join(OUT, 'index.html');
if (!existsSync(htmlPath)) {
  console.error('out/index.html missing: run npm run build first');
  process.exit(2);
}
const html = readFileSync(htmlPath);
const text = html.toString('utf8');
const gz = (buf) => gzipSync(buf, { level: 9 }).length;

const refs = (re) => [...new Set([...text.matchAll(re)].map((m) => m[1]))];
// Scripts that load on first paint (exclude async/preload-only references are still counted: conservative).
// noModule scripts (legacy polyfills) never execute in target browsers: excluded from first load.
const js = [...new Set([...text.matchAll(/<script([^>]*)src="([^"]+\.js)"([^>]*)>/g)]
  .filter((m) => !/noModule/i.test(m[1] + m[3]))
  .map((m) => m[2]))];
const css = refs(/<link[^>]+href="([^"]+\.css)"/g);
const size = (urls) =>
  urls.reduce((sum, u) => {
    const f = join(OUT, u.replace(/^\//, ''));
    if (!existsSync(f)) throw new Error(`Missing asset referenced by the export: ${u}`);
    return sum + gz(readFileSync(f));
  }, 0);

const result = { firstLoadJsGz: size(js), cssGz: size(css), htmlGz: gz(html) };
let failed = false;
for (const [k, v] of Object.entries(result)) {
  const limit = budgets[k];
  const ok = v <= limit;
  if (!ok) failed = true;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${k}: ${(v / 1024).toFixed(1)} KB / ${(limit / 1024).toFixed(1)} KB`);
}
console.log(`(${js.length} script files, ${css.length} css files)`);
process.exit(failed ? 1 : 0);
