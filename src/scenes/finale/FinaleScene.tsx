'use client';
import { useRef } from 'react';
import { COPY } from '@/content/copy';
import { SITE } from '@/content/site';
import { ResponsivePoster } from '@/components/media/ResponsivePoster';
import { CinematicVideo } from '@/components/media/CinematicVideo';
import { useExperience } from '@/providers/ExperienceProvider';
import { useScene } from '@/motion/useScene';

export function FinaleScene({ wordmark }: { wordmark: string }) {
  const root = useRef<HTMLElement>(null);
  const { tier } = useExperience();

  useScene(root, ({ gsap, ScrollTrigger, scope, reduced, onCleanup }) => {
    if (reduced) return;
    const stage = scope.querySelector<HTMLElement>('.finale__stage');
    const line = scope.querySelector<HTMLElement>('.finale__line');
    const strokes = scope.querySelectorAll('.finale__mark svg g[stroke] > path');
    const rest = scope.querySelectorAll('.finale__tagline, .finale__lede, .finale__cta');
    if (!stage || !line) return;
    scope.dataset.motion = 'on';

    gsap.set(line, { xPercent: -120, autoAlpha: 1 });
    gsap.set(strokes, { drawSVG: '0%' });
    gsap.set(rest, { autoAlpha: 0, y: 24 });

    // Sticky stage holds the final plane for one extra screen (CSS height); this trigger only tracks it.
    const pin = ScrollTrigger.create({
      trigger: scope,
      start: 'top top',
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      refreshPriority: 10,
    });

    // The meridian returns, crosses, and becomes the underline of the wordmark (fires once, not scrubbed).
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
    tl.to(line, { xPercent: 0, duration: 0.9 })
      .to(strokes, { drawSVG: '100%', duration: 1.4, ease: 'power2.inOut', stagger: 0.06 }, 0.5)
      .to(rest, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.12 }, 1.6);
    const trig = ScrollTrigger.create({ trigger: scope, start: 'top 40%', once: true, onEnter: () => tl.play() });

    onCleanup(() => {
      pin.kill();
      trig.kill();
      tl.kill();
      gsap.set([line, strokes, rest], { clearProps: 'all' });
      delete scope.dataset.motion;
    });
  });

  const author = SITE.authorName;
  return (
    <section id="final-moment" ref={root} className="finale chapter" aria-labelledby="finale-title">
      <div className="finale__stage">
        <div className="finale__media">
          <ResponsivePoster src="hero/final-desktop.webp" mobileSrc="mobile/final-portrait.webp" alt={tier === 'mobile' ? COPY.finale.posterAltMobile : COPY.finale.posterAlt} className="finale__poster" />
          <CinematicVideo id="final" className="finale__video" posterAlt={COPY.finale.posterAlt} labels={{ play: "Play the final moment", pause: "Pause the clip", replay: "Replay the final moment", unavailable: COPY.heart.unavailable }} />
        </div>
        <div className="finale__shade" aria-hidden="true" />
        <div className="finale__copy">
          <p className="eyebrow">{COPY.finale.overline}</p>
          <h2 id="finale-title" className="finale__title">
            <span className="finale__mark">
              <span className="sr-only">CHRONOS</span>
              <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: wordmark }} />
              <span className="finale__line" aria-hidden="true" />
            </span>
            <span className="finale__tagline display">{COPY.tagline}</span>
          </h2>
          <p className="finale__lede">{COPY.finale.lede}</p>
          <p className="finale__cta">
            {COPY.finale.cta(author)}{' '}
            {SITE.contactReady ? (
              <a className="btn btn--primary" href={SITE.contactUrl} rel="noopener noreferrer">{COPY.finale.ctaLink}</a>
            ) : (
              <span className="btn btn--primary" aria-disabled="true" role="link" tabIndex={0}>{COPY.finale.ctaLink}</span>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
