'use client';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { configuratorImage } from '@/lib/assets/assets';
import { hasConfigParams, parseConfig, serializeConfig, shareUrl } from '@/lib/config-url';
import { configuratorReducer, initialState, same, type ConfiguratorAction } from './configurator.reducer';
import { COPY } from '@/content/copy';
import type { Configuration } from '@/content/variants';

const cache = new Map<string, Promise<void>>();

/** Decode an image once; resolves when it can be painted without flashing. */
export function preloadConfig(c: Configuration, signal?: { cancelled: boolean }): Promise<void> {
  const url = configuratorImage(c).url;
  if (!cache.has(url)) {
    const p = new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => (img.decode ? img.decode().then(() => resolve(), () => resolve()) : resolve());
      img.onerror = () => reject(new Error(`failed ${url}`));
      img.src = url;
    });
    cache.set(url, p);
    p.catch(() => cache.delete(url)); // allow retry
  }
  void signal;
  return cache.get(url)!;
}

export function useConfigurator() {
  const [state, dispatch] = useReducer(configuratorReducer, undefined, () => initialState());
  const [linkFallback, setLinkFallback] = useState<string | null>(null);
  const hydrated = useRef(false);

  // Hydrate from the URL once (client only). Invalid values silently fall back to defaults.
  useEffect(() => {
    if (hasConfigParams(window.location.search)) dispatch({ type: 'hydrate', config: parseConfig(window.location.search) });
    hydrated.current = true;
    // Warm the cache with the initial view and its reverse, but only once the chapter is about to be seen.
    const c = parseConfig(window.location.search);
    const el = document.getElementById('make-time-yours');
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        void preloadConfig(c).catch(() => {});
        void preloadConfig({ ...c, view: c.view === 'front' ? 'back' : 'front' }).catch(() => {});
      },
      { rootMargin: '100% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Load the selected image; swap only after it decoded. Stale results are dropped by the reducer.
  useEffect(() => {
    if (state.status !== 'pending') return;
    const target = state.selected;
    let live = true;
    preloadConfig(target).then(
      () => live && dispatch({ type: 'loaded', config: target }),
      () => live && dispatch({ type: 'failed', config: target }),
    );
    return () => {
      live = false;
    };
  }, [state.status, state.selected]);

  // Mirror the shown configuration in the URL (replaceState: no history spam), keep the chapter hash.
  useEffect(() => {
    if (!state.touched) return;
    const q = serializeConfig(state.shown);
    const url = `${window.location.pathname}?${q}${window.location.hash}`;
    history.replaceState(null, '', url);
  }, [state.shown, state.touched]);

  const prefetch = useCallback((c: Configuration) => {
    void preloadConfig(c).catch(() => {});
  }, []);

  const copyLink = useCallback(async () => {
    const url = shareUrl(state.shown, window.location);
    try {
      await navigator.clipboard.writeText(url);
      setLinkFallback(null);
      dispatch({ type: 'announce', text: COPY.configurator.copied });
    } catch {
      setLinkFallback(url); // Clipboard unavailable/denied: show a selectable field
    }
  }, [state.shown]);

  const act = useCallback((a: ConfiguratorAction) => dispatch(a), []);
  return { state, act, prefetch, copyLink, linkFallback, same };
}
