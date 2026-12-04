'use client';
import { useEffect, type DependencyList, type RefObject } from 'react';
import { useExperience } from '@/providers/ExperienceProvider';
import { CONDITIONS } from './conditions';
import { loadGsap, refreshScroll, type GsapModule } from './runtime';
import type { Tier } from '@/lib/capabilities';

export interface SceneContext extends GsapModule {
  /** User/OS reduced-motion (toggle OR media query). Build the static edition when true. */
  reduced: boolean;
  desktop: boolean;
  tier: Tier;
  scope: HTMLElement;
  /** Register extra teardown (event listeners, RAF, observers). Runs on revert. */
  onCleanup: (fn: () => void) => void;
}

/**
 * Standard scene hook: lazy GSAP + gsap.context scoped to `ref` + matchMedia, full revert on unmount or when
 * reduced-motion / breakpoint changes. At most one pinned ScrollTrigger per scene (convention, see TECH_ARCHITECTURE 5.2).
 */
export function useScene(
  ref: RefObject<HTMLElement | null>,
  build: (ctx: SceneContext) => void,
  deps: DependencyList = [],
) {
  const { reducedMotion, hydrated, tier } = useExperience();

  useEffect(() => {
    const scope = ref.current;
    if (!scope || !hydrated || reducedMotion) return;
    let disposed = false;
    const cleanups: Array<() => void> = [];
    let revert: (() => void) | undefined;

    loadGsap().then((g) => {
      if (disposed) return;
      const mm = g.gsap.matchMedia(scope);
      mm.add(CONDITIONS, (mctx) => {
        const c = mctx.conditions as { desktop: boolean; mobile: boolean; reduce: boolean };
        build({
          ...g,
          reduced: reducedMotion || c.reduce,
          desktop: c.desktop,
          tier,
          scope,
          onCleanup: (fn) => cleanups.push(fn),
        });
        return () => {
          while (cleanups.length) cleanups.pop()!();
        };
      });
      revert = () => mm.revert();
      refreshScroll(150); // Wait until the scenes have set their layout.
    }).catch(() => { /* The prerendered layout remains available. */ });

    return () => {
      disposed = true;
      revert?.();
      while (cleanups.length) cleanups.pop()!();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, reducedMotion, ...deps]);
}
