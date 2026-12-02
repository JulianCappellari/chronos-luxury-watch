'use client';
import { useRef, useState } from 'react';
import { COPY } from '@/content/copy';
import { CinematicVideo } from '@/components/media/CinematicVideo';
import { asset } from '@/lib/assets/assets';
import { PLATE_FOCUS } from '@/content/geometry.plates';
import { useScene } from '@/motion/useScene';

const N = COPY.craft.plates.length;

export function CraftScene() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(-1);
  const trig = useRef<{ start: number; end: number } | null>(null);

  useScene(root, ({ gsap, scope, reduced, onCleanup }) => {
    trig.current = null;
    if (reduced) return;
    const stage = scope.querySelector<HTMLElement>('.craft__stage');
    const plates = [...scope.querySelectorAll<HTMLElement>('.plate')];
    const dims = [...scope.querySelectorAll<HTMLElement>('.plate__dim')];
    const line = scope.querySelector<HTMLElement>('.craft__line');
    if (!stage || !plates.length || !line) return;
    scope.dataset.motion = 'on';

    const state = { p: 0 };
    const apply = (p: number) => {
      const f = p * N;
      const k = Math.min(N - 1, Math.floor(f));
      const local = f - k;
      plates.forEach((el, i) => {
        const r = i < k ? 100 : i === k ? local * 100 : 0;
        el.style.clipPath = `inset(0 0 ${(100 - r).toFixed(2)}% 0)`;
        el.style.visibility = r > 0 ? 'visible' : 'hidden';
        if (dims[i]) dims[i]!.style.opacity = i < k - 1 ? '0.6' : i === k - 1 ? String((0.6 * Math.min(1, local * 2)).toFixed(3)) : '0';
      });
      const sweeping = local > 0.001 && local < 0.999 && p < 0.999;
      line.style.opacity = sweeping ? '1' : '0';
      line.style.transform = `translate3d(0,${(local * stage.clientHeight).toFixed(1)}px,0)`;
      // text for plate k appears once the line passed 60%; earlier it stays on the previous plate
      const a = local > 0.6 ? k : k - 1;
      setActive((prev) => (prev === a ? prev : a));
    };
    const tween = gsap.to(state, {
      p: 1,
      ease: 'none',
      onUpdate: () => apply(state.p),
      scrollTrigger: {
        trigger: scope,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.5,
        invalidateOnRefresh: true,
        refreshPriority: 40,
        onRefresh: (self) => (trig.current = { start: self.start, end: self.end }),
      },
    });
    apply(0);
    onCleanup(() => {
      tween.scrollTrigger?.kill();
      tween.kill();
      delete scope.dataset.motion;
      for (const el of plates) el.removeAttribute('style');
      for (const el of dims) el.removeAttribute('style');
      line.removeAttribute('style');
      setActive(-1);
    });
  });

  const jump = (i: number) => {
    const t = trig.current;
    if (!t) {
      document.getElementById(`plate-${COPY.craft.plates[i]!.id}`)?.scrollIntoView({ block: 'center' });
      return;
    }
    window.scrollTo({ top: t.start + ((t.end - t.start) * (i + 0.78)) / N, behavior: 'smooth' });
  };

  return (
    <section id="crafted-to-perfection" ref={root} className="craft chapter" aria-labelledby="craft-title" data-active={active}>
      <div className="craft__stage">
        <div className="craft__intro">
          <p className="eyebrow">{COPY.craft.overline}</p>
          <h2 id="craft-title" className="display">{COPY.craft.title}</h2>
        </div>

        <div className="craft__plates">
          {COPY.craft.plates.map((p, i) => {
            const a = asset(p.asset);
            const f = PLATE_FOCUS[p.id as keyof typeof PLATE_FOCUS];
            return (
              <figure key={p.id} id={`plate-${p.id}`} className="plate" data-on={active === i} style={{ ['--focus' as string]: `${f[0] * 100}% ${f[1] * 100}%` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="plate__img" src={a.url} width={a.width} height={a.height} alt={p.alt} loading="lazy" decoding="async" data-scale-policy="macro" />
                {i === 0 && <CinematicVideo id="craft" className="plate__video" posterAlt={p.alt} labels={{ play: COPY.craft.videoLabel, pause: 'Pause the clip', replay: 'Replay the clip', unavailable: COPY.heart.unavailable }} />}
                <div className="plate__dim" aria-hidden="true" />
                <figcaption className="plate__text">
                  <span className="plate__label">{String(i + 1).padStart(2, '0')} · {p.label}</span>
                  <span className="plate__copy">{p.text}</span>
                  {p.datum && <span className="plate__datum">{p.datum}</span>}
                </figcaption>
              </figure>
            );
          })}
          <div className="craft__line" aria-hidden="true" />
        </div>

        <nav className="craft__index" aria-label={COPY.craft.index}>
          {COPY.craft.plates.map((p, i) => (
            <button key={p.id} type="button" aria-label={`${i + 1}. ${p.label}`} aria-current={active === i ? 'true' : undefined} onClick={() => jump(i)}>
              <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <span className="craft__index-label">{p.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}
