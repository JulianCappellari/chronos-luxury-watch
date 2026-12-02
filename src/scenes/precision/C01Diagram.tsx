'use client';
import { useRef } from 'react';
import { COPY } from '@/content/copy';
import { useScene } from '@/motion/useScene';

const LEGEND = [
  ['01', 'Barrel', 'Stored energy'],
  ['02', 'Crown', 'Winding and time setting'],
  ['03', 'Train', 'Transmission wheels'],
  ['04', 'Escapement', 'Energy delivery'],
  ['05', 'Balance', 'Regulating organ'],
] as const;

/** Conceptual calibre diagram. The SVG is prepared at build time (server) and drawn once on entry. */
export function C01Diagram({ svg }: { svg: string }) {
  const root = useRef<HTMLDivElement>(null);

  useScene(root, ({ gsap, scope, reduced, onCleanup }) => {
    if (reduced) return;
    const strokes = scope.querySelectorAll('svg g[stroke] > :is(path, line, circle, ellipse, polyline, rect, polygon)');
    if (!strokes.length) return;
    const tween = gsap.fromTo(
      strokes,
      { drawSVG: '0%' },
      {
        drawSVG: '100%',
        duration: 1.2,
        ease: 'power2.inOut',
        stagger: { each: 0.025, from: 'start' },
        scrollTrigger: { trigger: scope, start: 'top 72%', once: true },
      },
    );
    onCleanup(() => {
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(strokes, { clearProps: 'all' });
    });
  });

  return (
    <div ref={root} className="c01" id="c01-diagram">
      <div className="c01__copy">
        <h3 className="c01__title">{COPY.precision.c01Title}</h3>
        <p className="c01__note">{COPY.precision.c01Note}</p>
        <ol className="c01__legend" aria-label={COPY.precision.c01Alt}>
          {LEGEND.map(([n, name, text]) => (
            <li key={n}>
              <span className="c01__n">{n}</span>
              <strong>{name}</strong> <span>{text}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="c01__art" dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  );
}
