import { describe, expect, it } from 'vitest';
import { coverMap, projectCircle, rectDiagonal } from '@/lib/projection';
import { irisRadius, irisZoom } from '@/lib/iris';
import { ORIGIN_DESKTOP_SIZE, ORIGIN_PORTRAIT_SIZE, SAPPHIRE_ORIGIN_DESKTOP, SAPPHIRE_ORIGIN_PORTRAIT } from '@/content/geometry';
import { asset } from '@/lib/assets/assets';

const VIEWPORTS = [
  { w: 375, h: 667 }, { w: 390, h: 844 }, { w: 768, h: 1024 }, { w: 1024, h: 768 }, { w: 1440, h: 900 }, { w: 1920, h: 1080 }, { w: 2560, h: 1440 },
];

describe('coverMap', () => {
  it('matches CSS object-fit: cover math', () => {
    const m = coverMap({ w: 1920, h: 1080 }, { w: 1440, h: 900 }, [0.7, 0.5]);
    expect(m.scale).toBeCloseTo(900 / 1080, 6); // height-bound
    expect(m.offsetX).toBeCloseTo((1440 - 1920 * (900 / 1080)) * 0.7, 6);
    expect(m.offsetY).toBeCloseTo(0, 6);
  });
  it('same aspect maps corners to corners', () => {
    const c = projectCircle({ x: 0, y: 0, r: 10 }, { w: 1920, h: 1080 }, { w: 960, h: 540 }, [0.5, 0.5]);
    expect(c).toMatchObject({ x: 0, y: 0, r: 5 });
  });
});

describe('sapphire stays inside the viewport and inside the poster in 7 viewports', () => {
  for (const vp of VIEWPORTS) {
    it(`${vp.w}x${vp.h}`, () => {
      const portrait = vp.w < 768;
      const img = portrait ? ORIGIN_PORTRAIT_SIZE : ORIGIN_DESKTOP_SIZE;
      const key = portrait ? 'mobile/origin-portrait.webp' : 'hero/origin-desktop.webp';
      const focal = asset(key).focalPoint;
      const s = portrait ? SAPPHIRE_ORIGIN_PORTRAIT : SAPPHIRE_ORIGIN_DESKTOP;
      expect(asset(key).width).toBe(img.w);
      const c = projectCircle(s, img, vp, focal);
      expect(c.r).toBeGreaterThan(0);
      // Centre must be visible; on very tall/narrow boxes the watch may be partially cropped but never off screen.
      expect(c.x).toBeGreaterThan(0);
      expect(c.x).toBeLessThan(vp.w);
      expect(c.y).toBeGreaterThan(0);
      expect(c.y).toBeLessThan(vp.h);
    });
  }
});

describe('irisRadius', () => {
  const rs = 300;
  const rmax = rectDiagonal({ w: 1440, h: 900 });
  it('starts closed, ends covering the viewport', () => {
    expect(irisRadius(0, rs, rmax)).toBe(0);
    expect(irisRadius(1, rs, rmax)).toBeCloseTo(rmax, 6);
  });
  it('at 50% equals the zoomed sapphire radius', () => {
    expect(irisRadius(0.5, rs, rmax)).toBeCloseTo(rs * irisZoom(0.5), 6);
  });
  it('is monotonic', () => {
    let prev = -1;
    for (let i = 0; i <= 100; i++) {
      const r = irisRadius(i / 100, rs, rmax);
      expect(r).toBeGreaterThanOrEqual(prev);
      prev = r;
    }
  });
  it('clamps out of range progress', () => {
    expect(irisRadius(-1, rs, rmax)).toBe(0);
    expect(irisRadius(2, rs, rmax)).toBeCloseTo(rmax, 6);
  });
});

import { PRECISION_STAGES, SEQUENCE_FRAMES, anchorAt, stageForProgress } from '@/content/precision';
import { sequence } from '@/lib/assets/assets';

describe('precision stages', () => {
  it('match the real sequence length and have increasing frames inside range', () => {
    expect(sequence('layers').frames).toHaveLength(SEQUENCE_FRAMES);
    let prev = -1;
    for (const s of PRECISION_STAGES) {
      expect(s.frame).toBeGreaterThan(prev);
      expect(s.frame).toBeLessThan(SEQUENCE_FRAMES);
      prev = s.frame;
      for (const v of [...s.anchor, ...s.anchorEnd, ...s.slot]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
    }
  });
  it('stageForProgress: none before first, last at the end, monotonic', () => {
    expect(stageForProgress(0)).toBe(-1);
    expect(stageForProgress(1)).toBe(PRECISION_STAGES.length - 1);
    let p = -1;
    for (let i = 0; i <= 100; i++) { const s = stageForProgress(i / 100); expect(s).toBeGreaterThanOrEqual(p); p = s; }
  });
  it('anchorAt interpolates from stage anchor to end anchor', () => {
    const s = PRECISION_STAGES[0]!;
    expect(anchorAt(0, s.frame)).toEqual(s.anchor);
    expect(anchorAt(0, SEQUENCE_FRAMES - 1)).toEqual(s.anchorEnd);
    expect(anchorAt(0, 0)).toEqual(s.anchor); // clamped before the stage frame
  });
});
