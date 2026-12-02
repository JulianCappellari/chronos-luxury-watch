import { describe, expect, it } from 'vitest';
import { assertSafeSvg, c01DiagramMarkup, wordmarkMarkup } from '@/lib/inline-svg';

describe('inline SVG safety', () => {
  it('rejects scripts, handlers, javascript: urls and foreignObject', () => {
    for (const bad of [
      '<svg><script>alert(1)</script></svg>',
      '<svg onload="x()"></svg>',
      '<svg><a href="javascript:alert(1)"/></svg>',
      '<svg><foreignObject/></svg>',
      '<svg><use href="https://evil.test/x.svg#a"/></svg>',
      '<div>not svg</div>',
    ]) expect(() => assertSafeSvg(bad)).toThrow();
  });
  it('accepts the real project SVGs after preparation', () => {
    const c01 = c01DiagramMarkup();
    const wm = wordmarkMarkup();
    expect(c01).toContain('<svg');
    expect(wm).toContain('<svg');
    expect(() => assertSafeSvg(c01)).not.toThrow();
    expect(() => assertSafeSvg(wm)).not.toThrow();
  });
  it('C01 keeps numerals but drops captions and the opaque background', () => {
    const c01 = c01DiagramMarkup();
    expect(c01).not.toMatch(/Barrilete|Escape|architecture of C01|Planta editorial/);
    expect(c01).toMatch(/>01</);
    expect(c01).not.toContain('fill="#101319"');
  });
  it('numerals 01 and 05 are moved next to their leader lines', () => {
    const c01 = c01DiagramMarkup();
    expect(c01).toMatch(/x="314" text-anchor="end"[^>]*>01</);
    expect(c01).toMatch(/x="314" text-anchor="end"[^>]*>05</);
    expect(c01).not.toContain('x="65"');
    expect(c01).toContain('viewBox="230 0 1210 930"');
  });
  it('is hidden from assistive tech (page supplies the text alternative)', () => {
    expect(c01DiagramMarkup()).toContain('aria-hidden="true"');
  });
});
