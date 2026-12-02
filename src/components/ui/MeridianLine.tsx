'use client';
import { useRef } from 'react';
import { useScene } from '@/motion/useScene';

/**
 * The meridian between chapters: a 1px line of light that is drawn across the screen as it scrolls through the
 * viewport (scrubbed), linking the end of one chapter to the start of the next. Static (full width) without motion.
 */
export function MeridianLine({ tone = 'warm' }: { tone?: 'warm' | 'cool' }) {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref, ({ gsap, scope, reduced, onCleanup }) => {
    if (reduced) return;
    const bar = scope.querySelector<HTMLElement>('.meridian__bar');
    if (!bar) return;
    const tween = gsap.fromTo(
      bar,
      { scaleX: 0, opacity: 0.2 },
      { scaleX: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: scope, start: 'top 85%', end: 'top 35%', scrub: 0.5 } },
    );
    onCleanup(() => {
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(bar, { clearProps: 'all' });
    });
  });
  return (
    <div ref={ref} className="meridian" data-tone={tone} aria-hidden="true">
      <span className="meridian__bar" />
    </div>
  );
}
