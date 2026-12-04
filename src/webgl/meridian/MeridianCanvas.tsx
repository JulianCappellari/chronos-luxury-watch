'use client';
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { asset } from '@/lib/assets/assets';
import { loadHeroTextures, MeridianRenderer, type Uniforms } from './renderer';

export interface MeridianController {
  /** Live uniforms; mutate then call draw(). */
  u: Uniforms;
  draw: () => void;
}

export type ShaderFailure = 'hero:shader-timeout' | 'webgl:context-lost' | 'shader-error';

interface Props {
  /** Textures are only resident while active (released after chapter 2). */
  active: boolean;
  controllerRef: Ref<MeridianController | null>;
  onReady: () => void;
  onFail: (reason: ShaderFailure) => void;
  /** Texture load budget before falling back to the lit poster. */
  timeoutMs?: number;
}

const URLS = () => ({
  dark: asset('hero/origin-registered-dark.webp').url,
  lit: asset('hero/origin-desktop.webp').url,
  depth: asset('textures/origin-desktop-depth.png').url,
  mask: asset('textures/origin-desktop-mask.png').url,
});

export function MeridianCanvas({ active, controllerRef, onReady, onFail, timeoutMs = 1200 }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<MeridianRenderer | null>(null);
  const initial = useRef({ sweep: 0, reveal: 0, idle: 0, pointer: [0.7, 0.5] as [number, number] });
  const cbs = useRef({ onReady, onFail });
  useEffect(() => {
    cbs.current = { onReady, onFail };
  });
  const everReady = useRef(false);

  useImperativeHandle(controllerRef, () => ({
    get u() {
      return renderer.current?.u ?? initial.current;
    },
    draw: () => renderer.current?.draw(),
  }));

  useEffect(() => {
    const el = canvas.current;
    if (!el || !active) return;
    const ctl = new AbortController();
    const keep = initial.current;
    let r: MeridianRenderer | null = null;
    let ro: ResizeObserver | undefined;
    let lost = false;
    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      el.dataset.ready = 'false';
      cbs.current.onFail('webgl:context-lost');
    };
    el.addEventListener('webglcontextlost', onLost);

    loadHeroTextures(URLS(), everReady.current ? 4000 : timeoutMs, ctl.signal).then(
      (tex) => {
        if (ctl.signal.aborted || lost) return Object.values(tex).forEach((b) => b.close());
        try {
          r = new MeridianRenderer(el, tex);
        } catch {
          Object.values(tex).forEach((b) => b.close());
          return cbs.current.onFail('shader-error');
        }
        // Textures live on the GPU now; free the CPU-side bitmaps.
        Object.values(tex).forEach((b) => b.close());
        if (everReady.current) Object.assign(r.u, { sweep: 1, reveal: 1, idle: 0 }); // returning to the hero: no new ignition
        renderer.current = r;
        r.u.pointer = [...initial.current.pointer];
        ro = new ResizeObserver(() => {
          r?.resize(el.clientWidth, el.clientHeight);
          r?.draw();
        });
        ro.observe(el);
        r.resize(el.clientWidth, el.clientHeight);
        r.draw();
        el.dataset.ready = 'true';
        if (!everReady.current) {
          everReady.current = true;
          cbs.current.onReady();
        }
      },
      (err: unknown) => {
        if (ctl.signal.aborted) return;
        const timeout = err instanceof DOMException && err.name === 'TimeoutError';
        cbs.current.onFail(timeout ? 'hero:shader-timeout' : 'shader-error');
      },
    );

    return () => {
      ctl.abort();
      ro?.disconnect();
      el.removeEventListener('webglcontextlost', onLost);
      if (r) {
        keep.pointer = [...r.u.pointer];
        r.dispose();
      }
      renderer.current = null;
      el.dataset.ready = 'false';
    };
  }, [active, timeoutMs]);

  return <canvas ref={canvas} className="origin__canvas" aria-hidden="true" data-ready="false" />;
}
