import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const FORBIDDEN = /<script|\son[a-z]+\s*=|javascript:|<foreignObject|<iframe|<use[^>]+href\s*=\s*["']https?:/i;

/** Throws if an SVG could execute code or pull remote content. Used at build time and in tests. */
export function assertSafeSvg(svg: string, name = 'svg'): string {
  if (FORBIDDEN.test(svg)) throw new Error(`Unsafe SVG content in ${name}`);
  if (!/^\s*<svg[\s>]/i.test(svg)) throw new Error(`${name} is not an <svg> document`);
  return svg;
}

export function readPublicSvg(relPath: string): string {
  const raw = readFileSync(join(process.cwd(), 'public', 'assets', 'chronos', relPath), 'utf8');
  return assertSafeSvg(raw, relPath);
}

/** Strips fixed ids/roles that collide with page semantics. The page supplies its own accessible name. */
export function prepareInlineSvg(svg: string, opts: { label?: string } = {}): string {
  let out = svg.replace(/\srole="img"/, '').replace(/<title>[\s\S]*?<\/title>/, '').replace(/<desc>[\s\S]*?<\/desc>/, '');
  out = out.replace(/<svg /, `<svg focusable="false" aria-hidden="true" `);
  if (opts.label) out = out.replace(/<svg /, `<svg data-label="${opts.label.replace(/"/g, '')}" `);
  return out;
}

/**
 * C01 diagram: keep the vector shapes and the 01-05 numerals; drop the Spanish captions and the header/footer
 * text (the page provides the English legend and headline in the DOM). Operates on a copy at build time.
 */
export function c01DiagramMarkup(): string {
  const svg = readPublicSvg('engineering/c01-diagram.svg');
  const kept = svg.replace(/<text\b[^>]*>([^<]*)<\/text>/g, (full, t: string) => (/^\s*0[1-5]\s*$/.test(t) ? full : ''));
  // Numerals 01 and 05 sit at the far left of the original drawing, ~270 units away from their leader lines.
  // Bring them next to the line start (right-aligned, same 20-unit gap the right-hand labels use) and trim the empty
  // left margin of the viewBox. Operates on the build-time copy only.
  const near = kept
    .replace(/<text([^>]*?)\sx="65"([^>]*)>(0[15])<\/text>/g, '<text$1 x="314" text-anchor="end"$2>$3</text>')
    .replace('viewBox="0 0 1440 930"', 'viewBox="230 0 1210 930"');
  // Remove the opaque background so the chapter's graphite shows through.
  const noBg = near.replace(/<rect width="1440" height="930" fill="#101319"\s*\/?>(<\/rect>)?/, '');
  return prepareInlineSvg(noBg);
}

export function wordmarkMarkup(): string {
  return prepareInlineSvg(readPublicSvg('product/chronos-wordmark.svg'));
}
