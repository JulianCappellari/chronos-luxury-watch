'use client';
import { useEffect, useRef, useState } from 'react';
import { COPY } from '@/content/copy';
import { asset, sequence } from '@/lib/assets/assets';
import { PRECISION_STAGES, SEQUENCE_FRAMES, anchorAt, stageForProgress, stageProgress } from '@/content/precision';
import { FrameSequenceCanvas, type SequenceController, type SequenceStatus } from '@/components/media/FrameSequenceCanvas';
import { useExperience } from '@/providers/ExperienceProvider';
import { useScene } from '@/motion/useScene';
import { loadGsap } from '@/motion/runtime';
import { C01Diagram } from './C01Diagram';

const frames = sequence('layers').frames;

/** Moves the active guide with its part while scrolling (direct DOM write; no React render per frame). */
function trackGuide(scope: HTMLElement, stage: number, frame: number) {
  const st = PRECISION_STAGES[stage]!;
  const [ax, ay] = anchorAt(stage, frame);
  const path = scope.querySelector('.precision__guide');
  const dot = scope.querySelector('.precision__dot');
  path?.setAttribute('d', `M${st.slot[0] * 960} ${st.slot[1] * 540} L${ax * 960} ${ay * 540}`);
  dot?.setAttribute('cx', String(ax * 960));
  dot?.setAttribute('cy', String(ay * 540));
}
const layersPoster = asset('engineering/layers.webp');

export function PrecisionScene({ c01Svg }: { c01Svg: string }) {
  const root = useRef<HTMLElement>(null);
  const ctrl = useRef<SequenceController>(null);
  const trig = useRef<{ start: number; end: number } | null>(null);
  const { reducedMotion, hydrated } = useExperience();
  const [stage, setStage] = useState(-1);
  const [near, setNear] = useState(false);
  const [status, setStatus] = useState<SequenceStatus>('idle');

  // Preload the 20 frames when the scene is about two screens away (i.e. as chapter 3 is entered).
  useEffect(() => {
    const el = root.current;
    if (!el || !hydrated || reducedMotion) return;
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setNear(true), { rootMargin: '250% 0px 250% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [hydrated, reducedMotion]);

  useScene(root, ({ ScrollTrigger, scope, reduced, onCleanup }) => {
    trig.current = null;
    if (reduced) return;
    const stageEl = scope.querySelector<HTMLElement>('.precision__stage');
    if (!stageEl) return;
    scope.dataset.motion = 'on';
    const st = ScrollTrigger.create({
      trigger: scope.querySelector('.precision__pin') ?? scope,
      start: 'top top',
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      refreshPriority: 30,
      onRefresh: (self) => (trig.current = { start: self.start, end: self.end }),
      onUpdate: (self) => {
        ctrl.current?.setProgress(self.progress);
        const s = stageForProgress(self.progress);
        if (s >= 0) trackGuide(scope, s, self.progress * (SEQUENCE_FRAMES - 1));
        setStage((prev) => (prev === s ? prev : s));
      },
    });
    onCleanup(() => {
      st.kill();
      delete scope.dataset.motion;
      setStage(-1);
    });
  });

  const motion = hydrated && !reducedMotion && status === 'ready';
  const goStage = (i: number) => {
    const n = Math.max(0, Math.min(PRECISION_STAGES.length - 1, i));
    const t = trig.current;
    if (t) {
      window.scrollTo({ top: t.start + (t.end - t.start) * stageProgress(n), behavior: 'smooth' });
    } else {
      setStage(n); // reduced / no scroll scene: stepper drives the static image directly
    }
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') (e.preventDefault(), goStage(stage + 1));
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') (e.preventDefault(), goStage(stage - 1));
  };

  const cur = stage >= 0 ? PRECISION_STAGES[stage]! : null;
  const staticFrame = cur ? frames[cur.frame]! : frames[0]!;
  const part = stage >= 0 ? COPY.precision.parts[stage] : undefined;

  return (
    <section id="beyond-precision" ref={root} className="precision chapter" aria-labelledby="precision-title" data-stage={stage} data-canvas={motion ? 'on' : 'off'}>
      <div className="precision__pin">
      <div className="precision__stage">
        <div className="precision__head">
          <p className="eyebrow">{COPY.precision.overline}</p>
          <h2 id="precision-title" className="display">{COPY.precision.title}</h2>
          <p className="precision__lede">{COPY.precision.lede}</p>
        </div>

        <div className="precision__viewer" tabIndex={0} role="group" aria-label={COPY.precision.alt} onKeyDown={onKey}>
          <div className="precision__canvas-wrap">
            {/* Fallback / reduced edition: still image of the current stage (or the overview) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="precision__fallback"
              src={reducedMotion && cur ? staticFrame.url : layersPoster.url}
              width={reducedMotion && cur ? staticFrame.width : layersPoster.width}
              height={reducedMotion && cur ? staticFrame.height : layersPoster.height}
              alt={COPY.precision.alt}
              loading="lazy"
              decoding="async"
            />
            {hydrated && !reducedMotion && (
              <FrameSequenceCanvas className="precision__canvas" frames={frames} active={near} controllerRef={ctrl} onStatus={setStatus} label={COPY.precision.alt} />
            )}
            <svg className="precision__guides" viewBox="0 0 960 540" aria-hidden="true" focusable="false">
              {motion && cur && <GuideLine key={cur.id} from={cur.slot} to={cur.anchor} />}
            </svg>
            {motion && cur && (
              <span className="precision__tag" key={`${cur.id}-tag`} style={{ left: `${cur.slot[0] * 100}%`, top: `${cur.slot[1] * 100}%` }}>
                <span>{COPY.precision.parts[stage]!.n}</span> {COPY.precision.parts[stage]!.name}
              </span>
            )}
          </div>
          <p className="precision__legend" aria-live="polite">
            {part ? (
              <>
                <strong>{part.n} · {part.name}</strong> {part.text}
              </>
            ) : (
              COPY.precision.lede
            )}
          </p>
        </div>

        <div className="precision__stepper" role="group" aria-label={COPY.precision.stepperLabel}>
          <button type="button" onClick={() => goStage(stage - 1)} disabled={stage <= 0}>{COPY.precision.prev}</button>
          <span className="precision__count" aria-hidden="true">{Math.max(stage + 1, 0)} / {PRECISION_STAGES.length}</span>
          <button type="button" onClick={() => goStage(stage + 1)} disabled={stage >= PRECISION_STAGES.length - 1}>{COPY.precision.next}</button>
        </div>

        <ol className="precision__parts" aria-label={COPY.precision.partsLabel}>
          {COPY.precision.parts.map((p, i) => (
            <li key={p.id} data-on={stage === i} aria-current={stage === i ? 'step' : undefined}>
              <span className="precision__part-n">{p.n}</span> {p.name}
            </li>
          ))}
        </ol>
      </div>

      </div>

      <C01Diagram svg={c01Svg} />
    </section>
  );
}

/** Guide line drawn from the label toward the part with DrawSVG (GSAP is the only motion engine for SVG strokes). */
function GuideLine({ from, to }: { from: [number, number]; to: [number, number] }) {
  const g = useRef<SVGGElement>(null);
  const x1 = from[0] * 960, y1 = from[1] * 540, x2 = to[0] * 960, y2 = to[1] * 540;
  const { reducedMotion } = useExperience();
  useEffect(() => {
    const el = g.current;
    if (!el || reducedMotion) return;
    let tween: { kill: () => void } | undefined;
    loadGsap().then(({ gsap }) => {
      if (!el.isConnected) return;
      const path = el.querySelector('path');
      const dot = el.querySelector('circle');
      const tl = gsap.timeline();
      tl.fromTo(path, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.32, ease: 'power2.out', onComplete: () => gsap.set(path, { clearProps: 'strokeDasharray,strokeDashoffset' }) })
        .fromTo(dot, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.16, ease: 'power2.out' }, '>-0.05');
      tween = tl;
    });
    return () => tween?.kill();
  }, [reducedMotion]);
  return (
    <g ref={g}>
      <path className="precision__guide" d={`M${x1} ${y1} L${x2} ${y2}`} />
      <circle className="precision__dot" cx={x2} cy={y2} r={5} />
    </g>
  );
}
