import { describe, expect, it } from 'vitest';
import { frameMix, mediaReducer, type MediaEvent, type MediaState } from '@/components/media/mediaState';

const run = (events: MediaEvent[], start: MediaState = 'idle') => events.reduce(mediaReducer, start);

describe('mediaReducer', () => {
  it('happy path', () => {
    expect(run(['request-play', 'loadedmetadata', 'play'])).toBe('playing');
    expect(run(['request-play', 'loadedmetadata', 'play', 'ended'])).toBe('ended');
  });
  it('pause event right before ended does not regress', () => {
    expect(run(['request-play', 'play', 'pause', 'ended'])).toBe('ended');
    expect(run(['play', 'ended', 'pause'])).toBe('ended');
  });
  it('play rejected (autoplay blocked) leaves a playable ready state', () => {
    expect(run(['request-play', 'play-rejected'])).toBe('ready');
  });
  it('error is terminal until reset', () => {
    expect(run(['request-play', 'error', 'play', 'loadedmetadata'])).toBe('error');
    expect(run(['error', 'reset'])).toBe('idle');
  });
  it('replay after ended', () => {
    expect(run(['play', 'ended', 'play'])).toBe('playing');
  });
  it('play then pause', () => {
    expect(run(['play', 'pause'])).toBe('paused');
  });
});

describe('frameMix', () => {
  it('extremes', () => {
    expect(frameMix(0, 20)).toEqual({ from: 0, to: 1, alpha: 0 });
    expect(frameMix(1, 20)).toEqual({ from: 19, to: 19, alpha: 0 });
  });
  it('midpoint crossfades', () => {
    const m = frameMix(0.5, 21); // f = 10
    expect(m).toEqual({ from: 10, to: 11, alpha: 0 });
    const q = frameMix(0.25, 6); // f = 1.25
    expect(q.from).toBe(1);
    expect(q.to).toBe(2);
    expect(q.alpha).toBeCloseTo(0.25, 6);
  });
  it('clamps and tolerates bad input', () => {
    expect(frameMix(-3, 5).from).toBe(0);
    expect(frameMix(9, 5)).toEqual({ from: 4, to: 4, alpha: 0 });
    expect(frameMix(NaN, 5).from).toBe(0);
    expect(frameMix(0.5, 1)).toEqual({ from: 0, to: 0, alpha: 0 });
    expect(frameMix(0.5, 0)).toEqual({ from: 0, to: 0, alpha: 0 });
  });
});
