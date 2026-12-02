'use client';
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import type { Asset } from '@/lib/assets/assets';
import { frameMix } from './mediaState';

export interface SequenceController {
  /** Draw at progress 0..1 (crossfading between adjacent frames). Cheap: no React render. */
  setProgress: (p: number) => void;
}

export type SequenceStatus = 'idle' | 'loading' | 'ready' | 'error';

interface Props {
  frames: Asset[];
  /** Start downloading/decoding when true (scene entered N-1). */
  active: boolean;
  controllerRef: Ref<SequenceController>;
  onStatus?: (s: SequenceStatus) => void;
  className?: string;
  label: string;
}

/** Canvas 2D frame-sequence player. Draws only when setProgress/resize are called (no RAF loop). */
export function FrameSequenceCanvas({ frames, active, controllerRef, onStatus, className, label }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const imgs = useRef<HTMLImageElement[]>([]);
  const progress = useRef(0);
  const ready = useRef(false);

  const draw = () => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || !ready.current) return;
    const { from, to, alpha } = frameMix(progress.current, imgs.current.length);
    const a = imgs.current[from];
    const b = imgs.current[to];
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, c.width, c.height);
    if (a) ctx.drawImage(a, 0, 0, c.width, c.height);
    if (b && alpha > 0.001) {
      ctx.globalAlpha = alpha;
      ctx.drawImage(b, 0, 0, c.width, c.height);
      ctx.globalAlpha = 1;
    }
  };

  useImperativeHandle(controllerRef, () => ({
    setProgress: (p: number) => {
      progress.current = p;
      draw();
    },
  }));

  useEffect(() => {
    if (!active || ready.current) return;
    let cancelled = false;
    onStatus?.('loading');
    Promise.all(
      frames.map(async (f) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = f.url;
        await img.decode();
        return img;
      }),
    )
      .then((loaded) => {
        if (cancelled) return;
        imgs.current = loaded;
        ready.current = true;
        onStatus?.('ready');
        draw();
      })
      .catch(() => !cancelled && onStatus?.('error'));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, frames]);

  // Keep the backing store matched to CSS size (DPR capped at 2).
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(c.clientWidth * dpr));
      const h = Math.max(1, Math.round(c.clientHeight * dpr));
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
        draw();
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(c);
    return () => ro.disconnect();
  }, []);

  return <canvas ref={canvas} className={className} role="img" aria-label={label} />;
}
