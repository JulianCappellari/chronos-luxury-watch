'use client';
import { useEffect } from 'react';
import { CHAPTERS } from '@/content/chapters';
import { useExperience } from '@/providers/ExperienceProvider';
import { goToChapter, hashToAnchor, syncHash } from '@/lib/navigation';
import { loadGsap } from '@/motion/runtime';

/**
 * Tracks the chapter at the viewport center, mirrors it in the hash (replaceState), and honours the initial
 * hash / back-forward once layout (fonts + pins) is settled.
 */
export function useChapterNavigation() {
  const { setActiveChapter, hydrated, reducedMotion } = useExperience();

  useEffect(() => {
    if (!hydrated) return;
    const ids = CHAPTERS.map((c) => c.anchor);
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const ch = CHAPTERS.find((c) => c.anchor === e.target.id);
          if (ch) {
            setActiveChapter(ch.id);
            if (settled) syncHash(ch.anchor);
          }
        }
      },
      { rootMargin: '-50% 0px -50% 0px', threshold: 0 },
    );
    els.forEach((el) => io.observe(el));

    let settled = false;
    let cancelled = false;
    history.scrollRestoration = 'manual';
    const start = hashToAnchor(window.location.hash);

    const settle = async () => {
      if (!start) {
        settled = true;
        return;
      }
      // Wait for fonts and GSAP pins to exist before computing the chapter start.
      await Promise.all([document.fonts?.ready, loadGsap().catch(() => null)]);
      await new Promise((r) => setTimeout(r, 350));
      if (cancelled) return;
      goToChapter(start);
      setTimeout(() => {
        if (!cancelled) {
          goToChapter(start); // second pass after pin spacers settle
          settled = true;
        }
      }, 300);
    };
    void settle();

    const onPop = () => {
      const a = hashToAnchor(window.location.hash);
      if (a) goToChapter(a);
      else window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPop);
    return () => {
      cancelled = true;
      io.disconnect();
      window.removeEventListener('popstate', onPop);
    };
  }, [hydrated, reducedMotion, setActiveChapter]);
}
