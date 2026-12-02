// Computes sha256 hashes of inline scripts in out/*.html and writes out/_headers (Netlify/Cloudflare format) +
// out/csp.json. Does not deploy anything. Usage: node scripts/csp-hashes.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const OUT = process.env.OUT_DIR ?? 'out';
const htmlFiles = readdirSync(OUT).filter((f) => f.endsWith('.html'));
const hashes = new Set();
for (const f of htmlFiles) {
  const html = readFileSync(join(OUT, f), 'utf8');
  for (const m of html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    if (!m[1]?.trim()) continue;
    hashes.add(`'sha256-${createHash('sha256').update(m[1], 'utf8').digest('base64')}'`);
  }
}
const csp = [
  "default-src 'self'",
  `script-src 'self' ${[...hashes].join(' ')}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self'",
  "connect-src 'self'",
  "font-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');
const headers = {
  'Content-Security-Policy': csp,
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Content-Type-Options': 'nosniff',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
};
writeFileSync(join(OUT, '_headers'), `/*\n${Object.entries(headers).map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n`);
writeFileSync(join(OUT, 'csp.json'), JSON.stringify({ headers, inlineScriptHashes: [...hashes] }, null, 2));
console.log(`CSP written: ${hashes.size} inline script hash(es) across ${htmlFiles.length} html file(s)`);
