// Lightweight lazy gateway to GSAP (no gsap import here: keeps first-load JS small).
export type GsapModule = typeof import('./gsap');

let mod: GsapModule | null = null;
let loading: Promise<GsapModule> | null = null;

export function loadGsap(): Promise<GsapModule> {
  loading ??= import('./gsap').then((m) => (mod = m)).catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

export const gsapIfLoaded = (): GsapModule | null => mod;

let refreshTimer: ReturnType<typeof setTimeout> | undefined;
/** Debounced ScrollTrigger.refresh used after fonts/media/layout changes. */
export function refreshScroll(delay = 120) {
  if (!mod) return;
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => mod?.ScrollTrigger.refresh(), delay);
}
