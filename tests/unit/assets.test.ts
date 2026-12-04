import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { allAssets, asset, configuratorImage, sequence, videoSource } from '@/lib/assets/assets';
import type { CaseId, SequenceId, StrapId, ViewId } from '@/lib/assets/assets';
import { parseRange } from '../../scripts/range.mjs';

describe('asset manifest', () => {
  it('has all 188 entries and every file exists on disk', () => {
    const all = allAssets();
    expect(all).toHaveLength(188);
    for (const a of all) expect(existsSync(join('public', a.url)), a.url).toBe(true);
  });
  it('every fallback/poster/mobile reference resolves', () => {
    for (const a of allAssets()) for (const r of [a.fallback, a.poster, a.mobile]) if (r) expect(() => asset(r)).not.toThrow();
  });
  it('covers all 12 configurator combinations', () => {
    const cases: CaseId[] = ['obsidian', 'titanium', 'champagne'];
    const straps: StrapId[] = ['carbon', 'umber'];
    const views: ViewId[] = ['front', 'back'];
    for (const caseId of cases)
      for (const strapId of straps)
        for (const view of views) expect(configuratorImage({ caseId, strapId, view }).url).toContain(`${caseId}-${strapId}-${view}`);
  });
  it('sequences have expected frame counts, ordered by time', () => {
    const expected: Record<SequenceId, number> = { origin: 15, heart: 12, craft: 11, layers: 20, final: 14, sapphire: 18, bridge: 16 };
    for (const [id, n] of Object.entries(expected) as [SequenceId, number][]) {
      const s = sequence(id);
      expect(s.frames).toHaveLength(n);
      const t = s.frames.map((f) => f.timeSeconds ?? -1);
      expect(t).toEqual([...t].sort((a, b) => a - b));
    }
  });
  it('video sources resolve with poster', () => {
    const v = videoSource('origin');
    expect(v.mp4.format).toBe('mp4');
    expect(v.webm?.format).toBe('webm');
    expect(v.mobile?.mp4.key).toBe('video/origin-cut-mobile.mp4');
  });
});

describe('parseRange', () => {
  it('handles forms', () => {
    expect(parseRange(undefined, 100)).toBeNull();
    expect(parseRange('bytes=0-1', 100)).toEqual({ start: 0, end: 1 });
    expect(parseRange('bytes=10-', 100)).toEqual({ start: 10, end: 99 });
    expect(parseRange('bytes=-10', 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange('bytes=0-500', 100)).toEqual({ start: 0, end: 99 });
    expect(parseRange('bytes=200-300', 100)).toBe('invalid');
    expect(parseRange('bytes=5-2', 100)).toBe('invalid');
    expect(parseRange('garbage', 100)).toBe('invalid');
  });
});
