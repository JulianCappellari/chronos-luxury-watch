import { describe, expect, it } from 'vitest';
import { contrast, over } from '@/lib/contrast';
import { COLORS, CONTRAST_PAIRS } from '@/content/tokens';
import { readFileSync } from 'node:fs';

describe('contrast math', () => {
  it('black on white is 21:1', () => expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1));
  it('is symmetric', () => expect(contrast('#123456', '#fedcba')).toBeCloseTo(contrast('#fedcba', '#123456'), 6));
  it('alpha compositing blends', () => expect(over('#ffffff', 0.5, '#000000')).toBe('#808080'));
});

describe('design token pairs', () => {
  for (const p of CONTRAST_PAIRS) {
    it(`${p.fg} on ${p.bg} (${p.use}) >= ${p.min}`, () => {
      expect(contrast(COLORS[p.fg], COLORS[p.bg])).toBeGreaterThanOrEqual(p.min);
    });
  }
  it('gunmetal and ruby are decorative only (documented below 4.5)', () => {
    expect(contrast(COLORS.gunmetal, COLORS.obsidian)).toBeLessThan(4.5);
    expect(contrast(COLORS.ruby, COLORS.obsidian)).toBeLessThan(4.5);
  });
  it('globals.css theme matches tokens', () => {
    const css = readFileSync('src/app/globals.css', 'utf8');
    for (const [name, hex] of Object.entries(COLORS)) expect(css.toLowerCase()).toContain(`--color-${name}: ${hex.toLowerCase()}`);
  });
});
