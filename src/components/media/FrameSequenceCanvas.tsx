'use client';
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import type { Asset } from '@/lib/assets/assets';
import { frameMix } from './mediaState';

export interface SequenceController {
  setProgress: (p: number) => void;
}

export type SequenceStatus = 'idle' | 'loading' | 'ready' | 'error';
const FRAME_DOWNLOAD_LIMIT = 3;

interface Props {
  frames: Asset[];
  active: boolean;
  controllerRef: Ref<SequenceController>;
  onStatus?: (s: SequenceStatus) => void;
  className?: string;
  label: string;
  decorative?: boolean;
  fit?: 'stretch' | 'cover';
  blend?: boolean;
}

/** Frame-sequence player that redraws on demand and settles to a single image at rest. */
export function FrameSequenceCanvas({ frames, active, controllerRef, onStatus, className, label, decorative, fit = 'stretch', blend = true }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const imgs = useRef<HTMLImageElement[]>([]);
  const progress = useRef(0);
  const settleTimer = useRef<number>(0);
  const settled = useRef(true);

  function draw() {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || !imgs.current.length) return;
    const { from, to, alpha } = frameMix(progress.current, imgs.current.length);
    const first = imgs.current[(settled.current || !blend) && alpha >= .5 ? to : from];
    if (!first) return;

    function paint(img: HTMLImageElement, opacity: number) {
      if (!c || !ctx) return;
      ctx.globalAlpha = opacity;
      if (fit === 'cover') {
        const scale = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight);
        const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
        ctx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
      } else {
        ctx.drawImage(img, 0, 0, c.width, c.height);
      }
    }

    paint(first, 1);
    const next = imgs.current[to];
    if (blend && !settled.current && alpha > .001 && next) paint(next, alpha);
    ctx.globalAlpha = 1;
  }

  useImperativeHandle(controllerRef, () => ({
    setProgress(p: number) {
      progress.current = p;
      if (blend) {
        settled.current = false;
        clearTimeout(settleTimer.current);
        settleTimer.current = window.setTimeout(() => { settled.current = true; draw(); }, 115);
      }
      draw();
    },
  }));

  useEffect(() => {
    if (!active) return;
    const target = canvas.current;
    if (!target) return;
    let cancelled = false;
    let nextFrame = 0;
    const pending = new Set<HTMLImageElement>();
    const loaded: HTMLImageElement[] = [];
    const cancel = () => {
      cancelled = true;
      for (const img of pending) img.removeAttribute('src');
      pending.clear();
    };
    onStatus?.('loading');
    const loadFrames = async () => {
      while (!cancelled && nextFrame < frames.length) {
        const index = nextFrame++;
        const img = new Image();
        img.decoding = 'async';
        img.fetchPriority = 'low';
        pending.add(img);
        img.src = frames[index]!.url;
        try {
          await img.decode();
          loaded[index] = img;
        } finally {
          pending.delete(img);
        }
      }
    };

    // Leave connections available for chapter media when a visitor skips ahead.
    void Promise.all(Array.from({ length: Math.min(FRAME_DOWNLOAD_LIMIT, frames.length) }, loadFrames)).then(() => {
      if (cancelled) return;
      imgs.current = loaded;
      draw();
      target.dataset.ready = 'true';
      onStatus?.('ready');
    }).catch(() => {
      if (cancelled) return;
      cancel();
      onStatus?.('error');
    });
    return () => {
      cancel();
      imgs.current = [];
      delete target.dataset.ready;
    };
    // Frames and active define the lifetime of the decoding operation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, frames]);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const resize = () => {
      // Cap both DPR and absolute resolution of the already rasterized source.
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5, 1600 / Math.max(1, c.clientWidth));
      const w = Math.max(1, Math.round(c.clientWidth * dpr));
      const h = Math.max(1, Math.round(c.clientHeight * dpr));
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
        draw();
      }
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(c);
    return () => { observer.disconnect(); clearTimeout(settleTimer.current); };
    // The canvas sizing observer is bound once for each mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={canvas} className={className} role={decorative ? undefined : 'img'} aria-hidden={decorative || undefined}
    aria-label={decorative ? undefined : label} />;
}
