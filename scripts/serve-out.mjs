// Static server for out/ with Range support (needed for video). PORT env, default 4317.
import { createServer } from 'node:http';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createGzip } from 'node:zlib';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { parseRange } from './range.mjs';

const ROOT = resolve(process.env.OUT_DIR ?? 'out');
const PORT = Number(process.env.PORT ?? 4317);
// CSP=1 applies the generated security headers (out/csp.json) so the policy can be verified locally.
const SECURITY = process.env.CSP === '1' ? JSON.parse(readFileSync(join(ROOT, 'csp.json'), 'utf8')).headers : {};
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.webm': 'video/webm', '.mp4': 'video/mp4',
  '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};

function resolveFile(urlPath) {
  let p = normalize(decodeURIComponent(urlPath.split('?')[0]));
  if (p.endsWith(sep) || p === '.') p = join(p, 'index.html');
  const full = resolve(ROOT, '.' + sep + p);
  if (full !== ROOT && !full.startsWith(ROOT + sep)) return null; // traversal guard
  try {
    const st = statSync(full);
    if (st.isDirectory()) return resolveFile(join(urlPath, 'index.html'));
    return { full, size: st.size };
  } catch {
    try {
      const alt = full + '.html';
      return { full: alt, size: statSync(alt).size };
    } catch {
      return null;
    }
  }
}

createServer((req, res) => {
  let f;
  try { f = resolveFile(req.url ?? '/'); } catch { f = null; }
  if (!f) { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('Not found'); return; }
  const type = MIME[extname(f.full)] ?? 'application/octet-stream';
  const range = parseRange(req.headers.range, f.size);
  const base = { ...SECURITY, 'content-type': type, 'accept-ranges': 'bytes', 'cache-control': 'no-cache' };
  if (range === 'invalid') { res.writeHead(416, { ...base, 'content-range': `bytes */${f.size}` }); res.end(); return; }
  if (range) {
    res.writeHead(206, { ...base, 'content-range': `bytes ${range.start}-${range.end}/${f.size}`, 'content-length': range.end - range.start + 1 });
    if (req.method === 'HEAD') { res.end(); return; }
    createReadStream(f.full, range).pipe(res);
    return;
  }
  const gz = (req.headers['accept-encoding'] ?? '').includes('gzip') && /^(text\/|application\/json|image\/svg)/.test(type);
  if (gz) {
    // Like a real static host: text assets are served gzipped (videos/images/models are not).
    res.writeHead(200, { ...base, 'content-encoding': 'gzip', vary: 'accept-encoding' });
    if (req.method === 'HEAD') { res.end(); return; }
    createReadStream(f.full).pipe(createGzip({ level: 6 })).pipe(res);
    return;
  }
  res.writeHead(200, { ...base, 'content-length': f.size });
  if (req.method === 'HEAD') { res.end(); return; }
  createReadStream(f.full).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`serving ${ROOT} on http://localhost:${PORT}`));
