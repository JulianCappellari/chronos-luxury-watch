'use client';
import { useEffect, useRef, useState } from 'react';
import { COPY } from '@/content/copy';
import { ResponsivePoster } from '@/components/media/ResponsivePoster';
import { CinematicVideo } from '@/components/media/CinematicVideo';
import { useScene } from '@/motion/useScene';
import { asset } from '@/lib/assets/assets';
import { useExperience } from '@/providers/ExperienceProvider';

const STATION_START = 0.25; // first quarter: title + clip; the rest is split in three stations

export function HeartScene() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(-1); // -1 = intro phase (poster + clip); stations start after 25% of the scroll
  const pinTrigger = useRef<{ start: number; end: number } | null>(null);
  const motionOn = useRef(false);
  const { hydrated } = useExperience();
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el || !hydrated) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry || entry.intersectionRatio <= 0) return;
      setNear(true);
      observer.disconnect();
    }, { threshold: .01 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [hydrated]);

  useScene(root, ({ gsap, ScrollTrigger, scope, reduced, onCleanup }) => {
    motionOn.current = false;
    pinTrigger.current = null;
    if (reduced) return;
    const stage = scope.querySelector<HTMLElement>('.heart__stage');
    if (!stage) return;
    motionOn.current = true;
    scope.dataset.motion = 'on';
    const st = ScrollTrigger.create({
      trigger: scope,
      start: 'top top',
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      refreshPriority: 50,
      onRefresh: (self) => (pinTrigger.current = { start: self.start, end: self.end }),
      onUpdate: (self) => {
        const t = (self.progress - STATION_START) / (1 - STATION_START);
        const i = t < 0 ? -1 : Math.min(2, Math.floor(t * 3));
        setActive((prev) => (prev === i ? prev : i));
      },
    });
    // Intro: title rises once the section is reached.
    const intro = gsap.from(scope.querySelectorAll('.heart__intro > *'), { autoAlpha: 0, y: 24, duration: 0.8, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: scope, start: 'top 70%', once: true } });
    onCleanup(() => {
      st.kill();
      intro.scrollTrigger?.kill();
      intro.kill();
      delete scope.dataset.motion;
      motionOn.current = false;
    });
  });

  const jumpTo = (i: number) => {
    setActive(i);
    const t = pinTrigger.current;
    if (!motionOn.current || !t) return; // static layout: the station is already visible
    const p = STATION_START + ((i + 0.5) / 3) * (1 - STATION_START);
    window.scrollTo({ top: t.start + (t.end - t.start) * p, behavior: 'smooth' });
  };

  return (
    <section id="heart-of-time" ref={root} className="heart chapter" aria-labelledby="heart-title" data-active-station={active}>
      <div className="heart__stage">
        <div className="heart__intro">
          <p className="eyebrow">{COPY.heart.overline}</p>
          <h2 id="heart-title" className="display">{COPY.heart.title}</h2>
          <p className="heart__note">{COPY.heart.note}</p>
        </div>

        <div className="heart__frame">
          {near && <ResponsivePoster src="movement/heart-macro.webp" alt={COPY.heart.posterAlt} scalePolicy="macro" className="heart__poster" />}
          <noscript><ResponsivePoster src="movement/heart-macro.webp" alt={COPY.heart.posterAlt} scalePolicy="macro" className="heart__poster" /></noscript>
          <CinematicVideo id="heart" className="heart__video" posterAlt={COPY.heart.posterAlt} />
          {near && COPY.heart.stations.map((s, i) => {
            const a = asset(s.asset);
            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={s.id} className="heart__station-img" data-i={i} src={a.url} width={a.width} height={a.height} alt="" aria-hidden="true" loading="lazy" decoding="async" data-on={active === i} />
            );
          })}
        </div>

        <nav className="heart__nav" aria-label={COPY.heart.stationNav}>
          {COPY.heart.stations.map((s, i) => (
            <button key={s.id} type="button" className="station__btn" aria-current={active === i ? 'step' : undefined} onClick={() => jumpTo(i)}>
              <span className="station__n">{i + 1}</span>
              <span className="station__label">{s.label}</span>
            </button>
          ))}
        </nav>

        <ol className="heart__stations">
          {COPY.heart.stations.map((s, i) => {
            const a = asset(s.asset);
            return (
              <li key={s.id} className="station" data-on={active === i}>
                {/* Figure used by the static / reduced edition only (hidden while the pinned scene runs) */}
                <div className="station__still">
                  {near && <ResponsivePoster src={a.key} alt={s.alt} scalePolicy="macro" className="station__fig" />}
                  <noscript><ResponsivePoster src={a.key} alt={s.alt} scalePolicy="macro" className="station__fig" /></noscript>
                </div>
                <p className="station__text"><strong>{s.label}.</strong> {s.text}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
