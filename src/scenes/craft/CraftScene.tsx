'use client';
import { useEffect, useRef, useState } from 'react';
import { COPY } from '@/content/copy';
import { CinematicVideo } from '@/components/media/CinematicVideo';
import { FrameSequenceCanvas, type SequenceController, type SequenceStatus } from '@/components/media/FrameSequenceCanvas';
import { asset, sequence } from '@/lib/assets/assets';
import { PLATE_FOCUS } from '@/content/geometry.plates';
import { PIN } from '@/content/geometry';
import { useExperience } from '@/providers/ExperienceProvider';
import { useScene } from '@/motion/useScene';

const N = COPY.craft.plates.length;
/** Pull-back from the strap macro to the closed watch, then the same pose without the strap = first frame of Precision. */
const BRIDGE_FRAMES = [...sequence('bridge').frames, sequence('layers').frames[0]!];
const bridgeStill = asset('sequences/bridge/15.webp');
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
type Rect = { l: number; t: number; w: number; h: number };

export function CraftScene() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(-1);
  const trig = useRef<{ start: number; end: number; plates: number } | null>(null);
  const bridgeCtrl = useRef<SequenceController>(null);
  const { hydrated, reducedMotion, saveData } = useExperience();
  const [near, setNear] = useState(false);
  const [bridgeStatus, setBridgeStatus] = useState<SequenceStatus>('idle');
  const bridgeReady = useRef(false);
  const reapply = useRef<(() => void) | null>(null);
  // Frames arriving while the page rests inside the pull-back (a jump, a restored position) must draw at once.
  useEffect(() => { bridgeReady.current = bridgeStatus === 'ready'; if (bridgeReady.current) reapply.current?.(); }, [bridgeStatus]);
  const bridgeOn = hydrated && !reducedMotion && !saveData;

  useScene(root, ({ gsap, scope, reduced, desktop, onCleanup }) => {
    trig.current = null;
    if (reduced) return;
    const stage = scope.querySelector<HTMLElement>('.craft__stage');
    const plates = [...scope.querySelectorAll<HTMLElement>('.plate')];
    const dims = [...scope.querySelectorAll<HTMLElement>('.plate__dim')];
    const line = scope.querySelector<HTMLElement>('.craft__line');
    if (!stage || !plates.length || !line) return;
    scope.dataset.motion = 'on';

    // Scroll share: the four plates first, then the bridge (the pull-back that opens Precision).
    const hasBridge = !saveData;
    const bridgeLen = desktop ? PIN.craftBridge.desktop : PIN.craftBridge.mobile;
    const platesLen = N * (desktop ? PIN.craftPerPlate.desktop : PIN.craftPerPlate.mobile);
    const share = hasBridge ? platesLen / (platesLen + bridgeLen) : 1;
    if (hasBridge) scope.dataset.bridge = 'on';
    const layer = hasBridge ? scope.querySelector<HTMLElement>('.craft__bridge') : null;
    const intro = scope.querySelector<HTMLElement>('.craft__intro');
    const plateBox = scope.querySelector<HTMLElement>('.craft__plates');
    const index = scope.querySelector<HTMLElement>('.craft__index');
    let rects: { a: Rect; b: Rect } | null = null;
    const rel = (el: Element, ref: DOMRect): Rect => { const r = el.getBoundingClientRect(); return { l: r.left - ref.left, t: r.top - ref.top, w: r.width, h: r.height }; };
    // Start = the last plate, end = where Precision draws its viewer, both relative to their own 100svh stage.
    const measure = () => {
      const pStage = document.querySelector<HTMLElement>('#beyond-precision .precision__stage');
      const wrap = pStage?.querySelector('.precision__canvas-wrap');
      rects = pStage && wrap ? { a: rel(plates[N - 1]!, stage.getBoundingClientRect()), b: rel(wrap, pStage.getBoundingClientRect()) } : null;
    };
    const bridge = (b: number) => {
      if (!layer) return;
      if (b > 0 && !rects) measure();
      const on = b > 0 && !!rects && bridgeReady.current;
      layer.dataset.on = on ? 'true' : 'false';
      const e = smooth(b);
      stage.style.backgroundColor = on ? `color-mix(in srgb, var(--color-graphite) ${(e * 100).toFixed(1)}%, var(--color-obsidian))` : '';
      // once the bridge frame has taken over, the plate underneath must not show around the shrinking frame
      if (plateBox) plateBox.style.opacity = on && b > 0.08 ? '0' : '';
      line.style.visibility = on ? 'hidden' : '';
      if (intro) intro.style.opacity = on ? String(1 - smooth(b / 0.3)) : '';
      if (index) index.style.opacity = on ? String(1 - smooth((b - 0.4) / 0.4)) : '';
      if (!on || !rects) return;
      const { a, b: z } = rects;
      layer.style.cssText = `opacity:${clamp01(b / 0.07).toFixed(3)};left:${(a.l + (z.l - a.l) * e).toFixed(1)}px;top:${(a.t + (z.t - a.t) * e).toFixed(1)}px;width:${(a.w + (z.w - a.w) * e).toFixed(1)}px;height:${(a.h + (z.h - a.h) * e).toFixed(1)}px`;
      bridgeCtrl.current?.setProgress(b);
    };

    const state = { p: 0 };
    const apply = (full: number) => {
      const p = Math.min(1, full / share);
      const b = hasBridge ? clamp01((full - share) / (1 - share)) : 0;
      if (hasBridge && full > share * 0.5) setNear(true);
      bridge(b);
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
      const a = b > 0.12 ? -1 : local > 0.6 ? k : k - 1;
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
        onRefresh: (self) => { trig.current = { start: self.start, end: self.end, plates: share }; rects = null; },
      },
    });
    reapply.current = () => apply(state.p);
    apply(0);
    onCleanup(() => {
      reapply.current = null;
      tween.scrollTrigger?.kill();
      tween.kill();
      delete scope.dataset.motion;
      delete scope.dataset.bridge;
      for (const el of plates) el.removeAttribute('style');
      for (const el of dims) el.removeAttribute('style');
      line.removeAttribute('style');
      stage.style.backgroundColor = '';
      intro?.removeAttribute('style');
      index?.removeAttribute('style');
      layer?.removeAttribute('style');
      plateBox?.removeAttribute('style');
      if (layer) layer.dataset.on = 'false';
      setActive(-1);
    });
  }, [saveData]);

  const jump = (i: number) => {
    const t = trig.current;
    if (!t) {
      document.getElementById(`plate-${COPY.craft.plates[i]!.id}`)?.scrollIntoView({ block: 'center' });
      return;
    }
    window.scrollTo({ top: t.start + ((t.end - t.start) * t.plates * (i + 0.78)) / N, behavior: 'smooth' });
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

        {bridgeOn && (
          <div className="craft__bridge" data-on="false" aria-hidden="true">
            <FrameSequenceCanvas className="craft__bridge-canvas" frames={BRIDGE_FRAMES} active={near} controllerRef={bridgeCtrl} onStatus={setBridgeStatus} label={COPY.craft.bridge.alt} decorative fit="cover" />
          </div>
        )}

        <nav className="craft__index" aria-label={COPY.craft.index}>
          {COPY.craft.plates.map((p, i) => (
            <button key={p.id} type="button" aria-label={`${i + 1}. ${p.label}`} aria-current={active === i ? 'true' : undefined} onClick={() => jump(i)}>
              <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <span className="craft__index-label">{p.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {(!hydrated || reducedMotion) && (
        <figure className="craft__bridge-still">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={bridgeStill.url} width={bridgeStill.width} height={bridgeStill.height} alt={COPY.craft.bridge.alt} loading="lazy" decoding="async" />
          <figcaption>{COPY.craft.bridge.caption}</figcaption>
        </figure>
      )}
    </section>
  );
}
