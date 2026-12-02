import { describe, expect, it } from 'vitest';
import { parseMotionPref, readMotionPref, resolveMotion, tierFor, writeMotionPref, detectCapabilities, MOTION_KEY } from '@/lib/capabilities';

describe('capabilities', () => {
  it('tiers', () => {
    expect([375, 767, 768, 1023, 1024, 1919, 1920].map(tierFor)).toEqual(['mobile', 'mobile', 'tablet', 'tablet', 'desktop', 'desktop', 'wide']);
  });
  it('only accepts exact motion prefs', () => {
    expect(parseMotionPref('full')).toBe('full');
    expect(parseMotionPref('reduced')).toBe('reduced');
    for (const bad of ['Full', 'REDUCED', '', 'true', null, undefined, '<script>']) expect(parseMotionPref(bad as string)).toBeNull();
  });
  it('system reduce wins; user reduce applies; otherwise full', () => {
    expect(resolveMotion(true, 'full')).toEqual({ reducedMotion: true, motionSource: 'system' });
    expect(resolveMotion(false, 'reduced')).toEqual({ reducedMotion: true, motionSource: 'user' });
    expect(resolveMotion(false, null).reducedMotion).toBe(false);
  });
  it('storage failures are tolerated', () => {
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => {} };
    expect(readMotionPref(broken)).toBeNull();
    expect(() => writeMotionPref(broken, 'reduced')).not.toThrow();
  });
  it('round-trips through storage', () => {
    const m = new Map<string, string>();
    const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
    writeMotionPref(s, 'reduced');
    expect(m.get(MOTION_KEY)).toBe('reduced');
    expect(readMotionPref(s)).toBe('reduced');
    writeMotionPref(s, null);
    expect(readMotionPref(s)).toBeNull();
  });
  it('detectCapabilities reads media queries, saveData and tolerates missing WebGL2', () => {
    const win = {
      innerWidth: 1440,
      navigator: { connection: { saveData: true }, deviceMemory: 8 },
      matchMedia: (q: string) => ({ matches: q.includes('reduce') }),
      localStorage: { getItem: () => null },
      document: { createElement: () => ({ getContext: () => null }) },
    } as unknown as Window;
    const c = detectCapabilities(win);
    expect(c).toMatchObject({ reducedMotion: true, motionSource: 'system', saveData: true, webgl2: false, tier: 'desktop', canInspect3D: false, deviceMemoryGb: 8, hydrated: true });
  });
});
