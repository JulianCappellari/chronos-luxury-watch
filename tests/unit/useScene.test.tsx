// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { useRef } from 'react';
import { ExperienceProvider } from '@/providers/ExperienceProvider';
import { useScene } from '@/motion/useScene';
import { gsapIfLoaded } from '@/motion/runtime';

beforeAll(() => {
  window.matchMedia = ((q: string) => ({
    matches: q.includes("min-width"), media: q, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
});
afterEach(cleanup);

let builds = 0;
function Scene() {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref, ({ ScrollTrigger, gsap, onCleanup }) => {
    builds++;
    const el = ref.current!.querySelector('.box')!;
    ScrollTrigger.create({ trigger: el, start: 'top top', end: '+=100', pin: true });
    const tw = gsap.to(el, { x: 10, scrollTrigger: { trigger: el, scrub: true } });
    onCleanup(() => tw.kill());
  });
  return (
    <div ref={ref}>
      <div className="box" />
    </div>
  );
}

async function settle() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 1500));
  });
}

describe('useScene', () => {
  it('creates ScrollTriggers on mount and leaves none after unmount', async () => {
    const { unmount } = render(<ExperienceProvider><Scene /></ExperienceProvider>);
    await settle();
    const g = gsapIfLoaded();
    expect(g, 'gsap should have been lazily loaded').not.toBeNull();
    expect(builds).toBeGreaterThan(0);
    expect(g!.ScrollTrigger.getAll().length).toBeGreaterThan(0);
    unmount();
    await settle();
    expect(g!.ScrollTrigger.getAll().length).toBe(0);
  });
});
