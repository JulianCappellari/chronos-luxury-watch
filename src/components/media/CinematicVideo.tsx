'use client';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { videoSource, type VideoSource } from '@/lib/assets/assets';
import { useExperience } from '@/providers/ExperienceProvider';
import { mediaReducer } from './mediaState';
import { COPY } from '@/content/copy';

interface Props {
  /** Video id: video/{id}.mp4 (+ .webm). */
  id: string;
  /** Portrait clip for < 768px: uses the mp4's `mobile` key if present. */
  className?: string;
  /** Autoplay once when 25% visible (only if motion allowed and no saveData). */
  playOnEnter?: boolean;
  labels?: { play: string; pause: string; replay: string; unavailable: string };
  onStateChange?: (s: ReturnType<typeof mediaReducer>) => void;
  /** Rendered under the video: poster stays visible until the video is ready. */
  posterAlt: string;
  /** Hide the visible control (the scene provides its own). */
  hideControls?: boolean;
}

const DEFAULT_LABELS = { play: COPY.heart.play, pause: COPY.heart.pause, replay: COPY.heart.replay, unavailable: COPY.heart.unavailable };

export function CinematicVideo({ id, className, playOnEnter = true, labels = DEFAULT_LABELS, onStateChange, posterAlt, hideControls }: Props) {
  const { hydrated, reducedMotion, saveData, tier } = useExperience();
  const ref = useRef<HTMLVideoElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [state, dispatch] = useReducer(mediaReducer, 'idle');
  const [src, setSrc] = useState<VideoSource | null>(null);
  const autoplayed = useRef(false);

  useEffect(() => {
    const el = wrap.current;
    if (!hydrated || !el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry || entry.intersectionRatio <= 0) return;
      setSrc(videoSource(id));
      observer.disconnect();
    }, { threshold: .01 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [hydrated, id]);

  useEffect(() => onStateChange?.(state), [state, onStateChange]);

  const play = useCallback(() => {
    const v = ref.current;
    if (!v) return;
    if (state === 'ended') v.currentTime = 0;
    autoplayed.current = true;
    dispatch('request-play');
    v.play().catch(() => dispatch('play-rejected'));
  }, [state]);

  // Play once when entering viewport; pause (never auto-resume) when leaving.
  useEffect(() => {
    const el = wrap.current;
    if (!el || !src) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const v = ref.current;
        if (!entry || !v) return;
        if (entry.intersectionRatio >= .25) {
          if (playOnEnter && !autoplayed.current && !reducedMotion && !saveData) {
            autoplayed.current = true;
            dispatch('request-play');
            v.play().catch(() => dispatch('play-rejected'));
          }
        } else if (!entry.isIntersecting && !v.paused) {
          v.pause();
        }
      },
      { threshold: [0, 0.25] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [src, playOnEnter, reducedMotion, saveData]);

  const mobile = tier === 'mobile' && src?.mobile;
  const mp4 = mobile ? src!.mobile!.mp4 : src?.mp4;
  const label = state === 'error' ? labels.unavailable : state === 'playing' ? labels.pause : state === 'ended' ? labels.replay : labels.play;

  return (
    <div ref={wrap} className={className} data-media-state={state}>
      {src && mp4 && state !== 'error' && (
        <video
          ref={ref}
          key={mp4.key}
          muted
          playsInline
          preload="none"
          aria-label={posterAlt}
          width={mp4.width}
          height={mp4.height}
          onLoadedMetadata={() => dispatch('loadedmetadata')}
          onPlaying={() => dispatch('play')}
          onPause={() => dispatch('pause')}
          onEnded={() => dispatch('ended')}
          onError={() => dispatch('error')}
          onClick={() => (state === 'playing' ? ref.current?.pause() : play())}
        >
          {!mobile && src.webm && <source src={src.webm.url} type="video/webm" />}
          <source src={mp4.url} type="video/mp4" />
        </video>
      )}
      {!hideControls && (
        <button
          type="button"
          className="media-btn"
          onClick={() => (state === 'playing' ? ref.current?.pause() : play())}
          disabled={state === 'error' || !src}
          data-state={state}
        >
          <span className="media-btn__icon" aria-hidden="true" data-icon={state === 'playing' ? 'pause' : state === 'ended' ? 'replay' : 'play'} />
          <span>{label}</span>
        </button>
      )}
      <span className="sr-only" role="status">
        {state === 'error' ? COPY.media.error : ''}
      </span>
    </div>
  );
}
