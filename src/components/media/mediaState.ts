export type MediaState = 'idle' | 'loading' | 'ready' | 'playing' | 'paused' | 'ended' | 'error';
export type MediaEvent =
  | 'request-play'
  | 'loadedmetadata'
  | 'play'
  | 'pause'
  | 'ended'
  | 'error'
  | 'play-rejected'
  | 'reset';

/** Pure transition table for CinematicVideo. `error` is terminal until `reset`. */
export function mediaReducer(state: MediaState, event: MediaEvent): MediaState {
  if (event === 'reset') return 'idle';
  if (state === 'error') return 'error';
  switch (event) {
    case 'error':
      return 'error';
    case 'request-play':
      return state === 'idle' ? 'loading' : state;
    case 'loadedmetadata':
      return state === 'loading' || state === 'idle' ? 'ready' : state;
    case 'play':
      return 'playing';
    case 'pause':
      // The browser fires `pause` just before `ended`: do not regress an ended clip.
      return state === 'ended' ? 'ended' : state === 'playing' ? 'paused' : state;
    case 'ended':
      return 'ended';
    case 'play-rejected':
      // Autoplay blocked: poster stays, user can press Play.
      return state === 'loading' || state === 'ready' || state === 'idle' ? 'ready' : state;
    default:
      return state;
  }
}

export interface FrameMix {
  from: number;
  to: number;
  alpha: number;
}

/** Maps scroll progress (0..1) onto a frame pair and crossfade alpha. Clamped; safe for count < 2. */
export function frameMix(progress: number, count: number): FrameMix {
  if (count <= 1) return { from: 0, to: 0, alpha: 0 };
  const p = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  const f = p * (count - 1);
  const from = Math.min(Math.floor(f), count - 1);
  const to = Math.min(from + 1, count - 1);
  return { from, to, alpha: from === to ? 0 : f - from };
}
