'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { COPY } from '@/content/copy';
import { ResponsivePoster } from '@/components/media/ResponsivePoster';
import { CinematicVideo } from '@/components/media/CinematicVideo';
import { MeridianCanvas, type MeridianController, type ShaderFailure } from '@/webgl/meridian/MeridianCanvas';
import { FOCAL, IMAGE_SIZE } from '@/webgl/meridian/renderer';
import { coverMap } from '@/lib/projection';
import { useExperience } from '@/providers/ExperienceProvider';
import { useScene } from '@/motion/useScene';
import { loadGsap } from '@/motion/runtime';
import { MOTION } from '@/motion/tokens';
import { buildIris } from '@/scenes/iris/iris.timeline';
import { asset } from '@/lib/assets/assets';

const SILHOUETTE = asset('hero/origin-silhouette.webp');
type Engine = 'poster' | 'shader' | 'video';

/** Hero: shader ignition (desktop + WebGL2) -> produced clip (mobile / no WebGL2) -> lit poster (reduced / saveData). */
export function OriginScene() {
  const root = useRef<HTMLElement>(null);
  const ctrl = useRef<MeridianController | null>(null);
  const skipRef = useRef<() => void>(() => {});
  const { hydrated, reducedMotion, saveData, tier, webgl2 } = useExperience();
  const [done, setDone] = useState(false); // ignition finished (any engine)
  const [showSkip, setShowSkip] = useState(false);
  const [shaderFailed, setShaderFailed] = useState<ShaderFailure | null>(null);
  const [shaderReady, setShaderReady] = useState(false);
  const [canvasActive, setCanvasActive] = useState(true);

  const wantsShader = hydrated && !reducedMotion && !saveData && webgl2 && tier !== 'mobile' && tier !== 'tablet';
  const engine: Engine = !hydrated || reducedMotion || saveData ? 'poster' : wantsShader && !shaderFailed ? 'shader' : 'video';

  const onVideoState = useCallback((s: string) => {
    if (s === 'ended' || s === 'error') setDone(true);
  }, []);
  const onShaderFail = useCallback((reason: ShaderFailure) => {
    setShaderFailed(reason);
    setShaderReady(false);
    document.documentElement.dataset.heroFallback = reason; // observable in tests/devtools
  }, []);

  // ---- shader ignition timeline (starts once the 4 textures are on the GPU) ----
  useEffect(() => {
    if (engine !== 'shader' || !shaderReady) return;
    let tl: { kill: () => void; progress: (v: number) => unknown } | undefined;
    let killed = false;
    loadGsap().then(({ gsap }) => {
      const c = ctrl.current;
      if (killed || !c) return;
      const u = c.u;
      const draw = () => c.draw();
      const t = gsap.timeline({ onUpdate: draw, onComplete: () => setDone(true) });
      t.to(u, { sweep: 1, duration: 1.6, ease: MOTION.ease.move }, 0.35).to(u, { reveal: 1, duration: 0.6, ease: 'power1.out' }, 1.95);
      tl = t;
      // test/capture hooks: deterministic frames by time (?lab=1)
      if (new URLSearchParams(location.search).has('lab')) {
        const sweepE = gsap.parseEase(MOTION.ease.move);
        const revE = gsap.parseEase('power1.out');
        const clamp = (v: number) => Math.min(1, Math.max(0, v));
        (window as unknown as Record<string, unknown>).__chronosHero = {
          setTime(sec: number) {
            t.pause();
            u.sweep = sweepE(clamp((sec - 0.35) / 1.6));
            u.reveal = revE(clamp((sec - 1.95) / 0.6));
            u.idle = 0;
            c.draw();
          },
        };
      }
      skipRef.current = () => {
        t.progress(1);
        setDone(true);
        setShowSkip(false);
      };
    });
    return () => {
      killed = true;
      tl?.kill();
    };
  }, [engine, shaderReady]);

  // ---- idle: light follows the pointer (fine pointers only); RAF only while it is moving ----
  useEffect(() => {
    if (engine !== 'shader' || !done) return;
    const el = root.current;
    if (!el || !window.matchMedia('(pointer: fine)').matches) return;
    let raf = 0;
    let lastMove = 0;
    let target = 0.7;
    let idleTween: { kill: () => void } | undefined;
    loadGsap().then(({ gsap }) => {
      const c = ctrl.current;
      if (c) idleTween = gsap.to(c.u, { idle: 1, duration: 0.6, onUpdate: () => c.draw() });
    });
    const loop = () => {
      const c = ctrl.current;
      if (!c) return;
      const cur = c.u.pointer[0];
      const next = cur + (target - cur) * 0.08;
      c.u.pointer = [next, 0.5];
      c.draw();
      raf = Math.abs(target - next) > 0.0005 && performance.now() - lastMove < 2000 ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const m = coverMap({ w: IMAGE_SIZE[0], h: IMAGE_SIZE[1] }, { w: el.clientWidth, h: el.clientHeight }, FOCAL);
      target = Math.min(1, Math.max(0, (e.clientX - m.offsetX) / (IMAGE_SIZE[0] * m.scale)));
      lastMove = performance.now();
      if (!raf) raf = requestAnimationFrame(loop);
    };
    el.addEventListener('pointermove', onMove);
    return () => {
      el.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
      idleTween?.kill();
    };
  }, [engine, done]);

  useScene(
    root,
    (ctx) => {
      const { gsap, SplitText, scope, reduced, desktop, onCleanup } = ctx;
      const html = document.documentElement;
      const ready = () => html.classList.add('hero-ready');
      const failsafe = window.setTimeout(ready, 3000);
      onCleanup(() => clearTimeout(failsafe));
      if (reduced) {
        ready();
        return;
      }

      // ---- ignition (text) ----
      const title = scope.querySelector<HTMLElement>('.origin__title');
      const tl = gsap.timeline({ defaults: { ease: MOTION.ease.title }, delay: 0.35 });
      let split: InstanceType<typeof SplitText> | undefined;
      document.fonts.ready.then(() => {
        if (!title || !scope.isConnected) return;
        split = SplitText.create(title, { type: 'lines', mask: 'lines', linesClass: 'origin__line' });
        ready();
        tl.from(split.lines, { yPercent: 110, duration: 1.1, stagger: MOTION.stagger.lines }, 0.35)
          .from(scope.querySelectorAll('.origin__overline, .origin__lede, .origin__scroll'), { autoAlpha: 0, y: MOTION.distance.rise, duration: MOTION.duration.base * 1.4, ease: MOTION.ease.enter, stagger: 0.1 }, 0.9)
          .from(document.querySelector('.site-header'), { autoAlpha: 0, duration: MOTION.duration.base, ease: MOTION.ease.enter }, 2.0);
      });
      const skipTimer = window.setTimeout(() => setShowSkip(true), 400);
      const hideSkip = window.setTimeout(() => setShowSkip(false), 4500);
      const baseSkip = skipRef.current;
      skipRef.current = () => {
        tl.progress(1);
        baseSkip();
        scope.querySelector<HTMLVideoElement>('video')?.pause();
        setDone(true);
        setShowSkip(false);
      };
      onCleanup(() => {
        clearTimeout(skipTimer);
        clearTimeout(hideSkip);
        split?.revert();
        tl.kill();
        skipRef.current = () => {};
      });

      // ---- iris transition (pinned scroll); frees the GPU once the hero has been passed ----
      buildIris(ctx, {
        desktop,
        onProgress: (p) => setCanvasActive(p < 0.995),
      });
    },
    [tier],
  );

  useEffect(() => {
    if (!canvasActive) document.documentElement.dataset.heroGpu = 'released';
    else delete document.documentElement.dataset.heroGpu;
  }, [canvasActive]);

  const lit = engine === 'poster' || done;
  const showMacro = hydrated && !reducedMotion && !saveData;
  return (
    <section id="the-origin" ref={root} className="origin" data-lit={lit ? 'true' : 'false'} data-engine={engine} data-shader-ready={shaderReady ? 'true' : 'false'} aria-labelledby="origin-title">
      <div className="origin__stage">
        <div className="origin__layer origin__layer--under" aria-hidden="true">
          {showMacro && <ResponsivePoster src="movement/heart-macro.webp" alt="" decorative className="origin__macro" scalePolicy="macro" />}
        </div>
        <div className="origin__layer origin__layer--poster">
          <div className="origin__poster-wrap">
            <ResponsivePoster
              src="hero/origin-desktop.webp"
              mobileSrc="mobile/origin-portrait.webp"
              alt={tier === 'mobile' ? COPY.origin.altMobile : COPY.origin.alt}
              priority
              className="origin__poster"
            />
            {/* Dark silhouette sits above the lit poster only while motion is on and the reveal has not happened. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="origin__dark" src={SILHOUETTE.url} width={SILHOUETTE.width} height={SILHOUETTE.height} alt="" aria-hidden="true" fetchPriority="high" />
            {engine === 'shader' && (
              <MeridianCanvas active={canvasActive} controllerRef={ctrl} onReady={() => setShaderReady(true)} onFail={onShaderFail} />
            )}
            {engine === 'video' && (
              <CinematicVideo id="origin" className="origin__video" hideControls playOnEnter posterAlt={COPY.origin.alt} onStateChange={onVideoState} />
            )}
          </div>
        </div>
        <div className="origin__shade" aria-hidden="true" />
        <div className="origin__copy">
          <p className="origin__overline eyebrow">{COPY.origin.overline}</p>
          <h1 id="origin-title" className="origin__title display">
            <span className="sr-only">CHRONOS ÉON 01: </span>
            {COPY.origin.title.join(' ')}
          </h1>
          <p className="origin__lede">{COPY.origin.lede}</p>
          <p className="origin__scroll">{COPY.origin.scroll}</p>
        </div>
        {showSkip && !lit && (
          <button type="button" className="origin__skip" onClick={() => skipRef.current()}>
            {COPY.origin.skipIntro}
          </button>
        )}
      </div>
    </section>
  );
}
