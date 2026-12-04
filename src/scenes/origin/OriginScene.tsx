'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { COPY } from '@/content/copy';
import { ResponsivePoster } from '@/components/media/ResponsivePoster';
import { CinematicVideo } from '@/components/media/CinematicVideo';
import { FrameSequenceCanvas, type SequenceController } from '@/components/media/FrameSequenceCanvas';
import { MeridianCanvas, type MeridianController, type ShaderFailure } from '@/webgl/meridian/MeridianCanvas';
import { useExperience } from '@/providers/ExperienceProvider';
import { useScene } from '@/motion/useScene';
import { loadGsap } from '@/motion/runtime';
import { buildIris } from '@/scenes/iris/iris.timeline';
import { sequence } from '@/lib/assets/assets';
import { FOCAL, IMAGE_SIZE } from '@/webgl/meridian/renderer';
import { coverMap } from '@/lib/projection';

const SAPPHIRE = sequence('sapphire').frames;
type Engine = 'poster' | 'shader' | 'video';

export function OriginScene() {
  const root = useRef<HTMLElement>(null);
  const ctrl = useRef<MeridianController | null>(null);
  const passage = useRef<SequenceController | null>(null);
  const timeline = useRef<{ progress: (value: number) => unknown } | null>(null);
  const passageRequested = useRef(false);
  const { hydrated, reducedMotion, saveData, tier, webgl2 } = useExperience();
  const [done, setDone] = useState(false);
  const [shaderFailed, setShaderFailed] = useState<ShaderFailure | null>(null);
  const [shaderReady, setShaderReady] = useState(false);
  const [canvasActive, setCanvasActive] = useState(true);
  const [revealVideo, setRevealVideo] = useState(false);
  const [passageActive, setPassageActive] = useState(false);
  const [entered, setEntered] = useState(false);

  const animate = hydrated && !reducedMotion && !saveData;
  const desktop = tier === 'desktop' || tier === 'wide';
  const engine: Engine = !animate ? 'poster' : desktop && webgl2 && !shaderFailed ? 'shader' : 'video';

  const onVideoState = useCallback((state: string) => {
    if (state === 'ended' || state === 'error') setDone(true);
  }, []);

  const onShaderFail = useCallback((reason: ShaderFailure) => {
    setShaderFailed(reason);
    setShaderReady(false);
    document.documentElement.dataset.heroFallback = reason;
  }, []);

  useEffect(() => {
    if (engine !== 'video' || done) return;
    // Let the prioritized poster paint before the fallback clip competes for bandwidth.
    let timer = 0;
    const queue = () => {
      timer = window.setTimeout(() => { if (window.scrollY < window.innerHeight * .35) setRevealVideo(true); }, 140);
    };
    if (document.readyState === 'complete') queue();
    else window.addEventListener('load', queue, { once: true });
    return () => {
      window.removeEventListener('load', queue);
      clearTimeout(timer);
    };
  }, [engine, done]);

  useEffect(() => {
    if (engine !== 'shader' || !shaderReady) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;

    void loadGsap().then(({ gsap }) => {
      const canvas = ctrl.current;
      if (disposed || !canvas) return;
      const u = canvas.u;
      const sweep = gsap.parseEase('power2.inOut');
      const finish = gsap.parseEase('power2.out');
      const start = .22;
      const duration = 2.16;
      const drawAt = (seconds: number) => {
        u.sweep = sweep(gsap.utils.clamp(0, 1, (seconds - start) / 1.52));
        u.reveal = finish(gsap.utils.clamp(0, 1, (seconds - 1.39) / .77));
        canvas.draw();
      };
      const clock = { seconds: 0 };
      const tween = gsap.to(clock, {
        seconds: duration, duration, ease: 'none',
        onUpdate: () => drawAt(clock.seconds), onComplete: () => setDone(true),
      });
      timeline.current = tween;
      const lab = window as Window & { __chronosHero?: { setTime: (seconds: number) => void } };
      if (new URLSearchParams(location.search).has('lab')) {
        lab.__chronosHero = { setTime: (seconds) => { tween.pause(); drawAt(seconds); } };
      }
      cleanup = () => {
        tween.kill();
        timeline.current = null;
        delete lab.__chronosHero;
      };
    }).catch(() => {
      if (!disposed) onShaderFail('shader-error');
    });

    return () => { disposed = true; cleanup?.(); };
  }, [engine, shaderReady, onShaderFail]);

  useEffect(() => {
    const el = root.current;
    if (!el || engine !== 'shader' || !done || !canvasActive || !matchMedia('(pointer: fine)').matches) return;
    let raf = 0;
    let target = .70;
    function draw() {
      raf = 0;
      const c = ctrl.current;
      if (!c) return;
      const previous = c.u.pointer[0];
      c.u.pointer = [previous + (target - previous) * .10, .50];
      c.u.idle = 1;
      c.draw();
      if (Math.abs(target - c.u.pointer[0]) > .0006) raf = requestAnimationFrame(draw);
    }
    function follow(event: PointerEvent) {
      if (!el || event.pointerType !== 'mouse') return;
      const m = coverMap({ w: IMAGE_SIZE[0], h: IMAGE_SIZE[1] }, { w: el.clientWidth, h: el.clientHeight }, FOCAL);
      target = Math.min(1, Math.max(0, (event.clientX - m.offsetX) / (IMAGE_SIZE[0] * m.scale)));
      if (!raf) raf = requestAnimationFrame(draw);
    }
    el.addEventListener('pointermove', follow);
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', follow); };
  }, [engine, done, canvasActive]);

  useScene(root, (ctx) => {
    if (ctx.reduced || saveData) return;
    buildIris(ctx, {
      desktop: ctx.desktop,
      onProgress: (p) => {
        if (p > 0.025 && p < .95 && ctx.desktop && !passageRequested.current) {
          passageRequested.current = true;
          setPassageActive(true);
        }
        if (p > .018) setEntered(true);
        if (p > .995 && passageRequested.current) {
          passageRequested.current = false;
          setPassageActive(false);
        }
        passage.current?.setProgress((p - .03) / .78);
        setCanvasActive(p < .16);
      },
    });
  }, [saveData]);

  useEffect(() => {
    if (!canvasActive) document.documentElement.dataset.heroGpu = 'released';
    else delete document.documentElement.dataset.heroGpu;
  }, [canvasActive]);

  function skip() {
    timeline.current?.progress(1);
    setDone(true);
    root.current?.querySelector('video')?.pause();
  }

  const lit = engine === 'poster' || done || entered;
  const showMacro = animate && (entered || passageActive);
  return (
    <section id="the-origin" ref={root} className="origin" data-lit={lit ? 'true' : 'false'} data-engine={engine} data-shader-ready={shaderReady ? 'true' : 'false'} aria-labelledby="origin-title">
      <div className="origin__stage">
        <div className="origin__layer origin__layer--under" aria-hidden="true">
          {showMacro && <ResponsivePoster src="movement/heart-macro.webp" alt="" decorative className="origin__macro" scalePolicy="macro" />}
          {animate && desktop && passageActive && (
            <FrameSequenceCanvas frames={SAPPHIRE} active controllerRef={passage}
              className="origin__passage" label="" fit="cover" blend={false} decorative />
          )}
        </div>
        <div className="origin__layer origin__layer--poster">
          <div className="origin__poster-wrap">
            <ResponsivePoster src="hero/origin-desktop.webp" mobileSrc="mobile/origin-cut.webp"
              mobileCompact="mobile/origin-cut-compact.webp"
              alt={tier === 'mobile' ? COPY.origin.altMobile : COPY.origin.alt}
              priority className="origin__poster" />
            {engine === 'shader' && (
              <MeridianCanvas active={canvasActive} controllerRef={ctrl}
                onReady={() => setShaderReady(true)} onFail={onShaderFail} />
            )}
            {engine === 'video' && revealVideo && (
              <CinematicVideo id="origin" className="origin__video" hideControls playOnEnter
                posterAlt={COPY.origin.alt} onStateChange={onVideoState} />
            )}
          </div>
        </div>
        <div className="origin__shade" aria-hidden="true" />
        <div className="origin__iris-edge" aria-hidden="true" />
        <div className="origin__copy">
          <p className="origin__overline eyebrow">{COPY.origin.overline}</p>
          <h1 id="origin-title" className="origin__title display">
            <span className="sr-only">CHRONOS ÉON 01. </span>
            {COPY.origin.title.join(' ')}
          </h1>
          <p className="origin__lede">{COPY.origin.lede}</p>
          <a className="origin__scroll" href="#heart-of-time">Discover the calibre <span aria-hidden="true">↓</span></a>
        </div>
        {animate && !lit && (shaderReady || revealVideo) && (
          <button type="button" className="origin__skip" onClick={skip}>{COPY.origin.skipIntro}</button>
        )}
      </div>
    </section>
  );
}
