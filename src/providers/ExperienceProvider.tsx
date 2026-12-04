'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_CAPABILITIES,
  detectCapabilities,
  motionStorage,
  readMotionPref,
  resolveMotion,
  tierFor,
  writeMotionPref,
  type Capabilities,
  type MotionPref,
} from '@/lib/capabilities';
import { refreshScroll } from '@/motion/runtime';

export interface Experience extends Capabilities {
  motionPref: MotionPref | null;
  setMotionPref: (pref: MotionPref) => void;
  activeChapter: string;
  setActiveChapter: (id: string) => void;
}

const noop = () => {};
const ExperienceContext = createContext<Experience>({
  ...DEFAULT_CAPABILITIES,
  motionPref: null,
  setMotionPref: noop,
  activeChapter: 'origin',
  setActiveChapter: noop,
});

export const useExperience = () => useContext(ExperienceContext);

/** Keeps <html data-motion> in sync; CSS keys the dark-silhouette overlay off `js-motion`. */
function syncRootMotion(reduced: boolean) {
  const root = document.documentElement;
  root.dataset.motion = reduced ? 'reduced' : 'full';
  root.classList.toggle('js-motion', !reduced);
}

export function ExperienceProvider({ children }: { children: React.ReactNode }) {
  const [caps, setCaps] = useState<Capabilities>(DEFAULT_CAPABILITIES);
  const [motionPref, setPref] = useState<MotionPref | null>(null);
  const [activeChapter, setActiveChapter] = useState('origin');

  useEffect(() => {
    const detected = detectCapabilities(window);
    // Capability detection needs the browser; running it post-hydration is the intended one-time sync.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCaps(detected);
    setPref(readMotionPref(motionStorage(window)));
    syncRootMotion(detected.reducedMotion);

    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () =>
      setCaps((c) => {
        const next = { ...c, systemReducedMotion: mql.matches, ...resolveMotion(mql.matches, readMotionPref(motionStorage(window))) };
        syncRootMotion(next.reducedMotion);
        return next;
      });
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setCaps((c) => (c.tier === tierFor(window.innerWidth) ? c : { ...c, tier: tierFor(window.innerWidth) })));
    };
    mql.addEventListener('change', onMotion);
    window.addEventListener('resize', onResize);
    document.fonts?.ready.then(() => refreshScroll(0));
    return () => {
      mql.removeEventListener('change', onMotion);
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(raf);
    };
  }, []);

  const setMotionPref = useCallback((pref: MotionPref) => {
    writeMotionPref(motionStorage(window), pref);
    setPref(pref);
    setCaps((c) => {
      const next = { ...c, ...resolveMotion(c.systemReducedMotion, pref) };
      syncRootMotion(next.reducedMotion);
      return next;
    });
  }, []);

  const value = useMemo<Experience>(
    () => ({ ...caps, motionPref, setMotionPref, activeChapter, setActiveChapter }),
    [caps, motionPref, setMotionPref, activeChapter],
  );
  return <ExperienceContext.Provider value={value}>{children}</ExperienceContext.Provider>;
}
