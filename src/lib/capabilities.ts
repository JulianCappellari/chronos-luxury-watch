export type Tier = 'mobile' | 'tablet' | 'desktop' | 'wide';
export type MotionPref = 'full' | 'reduced';
export const MOTION_KEY = 'chronos:motion';

/** Flipped to true only if the G-3D gate passes (see DECISION_LOG ADR-07). */
export const G3D_ENABLED = false;

export interface Capabilities {
  reducedMotion: boolean;
  motionSource: 'system' | 'user' | 'none';
  systemReducedMotion: boolean;
  saveData: boolean;
  webgl2: boolean;
  pointerFine: boolean;
  deviceMemoryGb: number | null;
  tier: Tier;
  canInspect3D: boolean;
  hydrated: boolean;
}

/** Conservative SSR / pre-hydration defaults. */
export const DEFAULT_CAPABILITIES: Capabilities = {
  reducedMotion: false,
  motionSource: 'none',
  systemReducedMotion: false,
  saveData: false,
  webgl2: false,
  pointerFine: false,
  deviceMemoryGb: null,
  tier: 'desktop',
  canInspect3D: false,
  hydrated: false,
};

export function tierFor(width: number): Tier {
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  if (width < 1920) return 'desktop';
  return 'wide';
}

/** Only exactly 'full' | 'reduced' are accepted; anything else is ignored. */
export function parseMotionPref(raw: string | null | undefined): MotionPref | null {
  return raw === 'full' || raw === 'reduced' ? raw : null;
}

export function motionStorage(win: Pick<Window, 'localStorage'>): Storage | null {
  try { return win.localStorage; } catch { return null; }
}

export function readMotionPref(storage: Pick<Storage, 'getItem'> | null): MotionPref | null {
  try {
    return parseMotionPref(storage?.getItem(MOTION_KEY));
  } catch {
    return null; // storage blocked
  }
}

export function writeMotionPref(storage: Pick<Storage, 'setItem' | 'removeItem'> | null, pref: MotionPref | null) {
  try {
    if (pref) storage?.setItem(MOTION_KEY, pref);
    else storage?.removeItem(MOTION_KEY);
  } catch {
    /* storage blocked: preference lives for the session only */
  }
}

/** Reduced when the OS asks for it OR the user chose Reduced. */
export function resolveMotion(system: boolean, pref: MotionPref | null) {
  if (system) return { reducedMotion: true, motionSource: 'system' as const };
  if (pref === 'reduced') return { reducedMotion: true, motionSource: 'user' as const };
  return { reducedMotion: false, motionSource: pref === 'full' ? ('user' as const) : ('none' as const) };
}

/** Creates and immediately releases a WebGL2 context. */
export function detectWebGL2(doc: Document): boolean {
  try {
    const canvas = doc.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

interface NavigatorExtras {
  connection?: { saveData?: boolean; effectiveType?: string };
  deviceMemory?: number;
}

export function detectCapabilities(win: Window): Capabilities {
  const nav = win.navigator as Navigator & NavigatorExtras;
  const mq = (q: string) => win.matchMedia?.(q).matches ?? false;
  const slow = ['slow-2g', '2g', '3g'].includes(nav.connection?.effectiveType ?? '');
  const saveData = Boolean(nav.connection?.saveData) || slow;
  const webgl2 = detectWebGL2(win.document);
  const deviceMemoryGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null;
  const system = mq('(prefers-reduced-motion: reduce)');
  const pref = readMotionPref(motionStorage(win));
  return {
    ...resolveMotion(system, pref),
    systemReducedMotion: system,
    saveData,
    webgl2,
    pointerFine: mq('(pointer: fine)'),
    deviceMemoryGb,
    tier: tierFor(win.innerWidth),
    canInspect3D: G3D_ENABLED && webgl2 && !saveData && (deviceMemoryGb ?? 4) >= 4,
    hydrated: true,
  };
}
