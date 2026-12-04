import type { Circle, Size } from '@/lib/projection';

/**
 * Measured geometry (image pixel space). Method: opened the posters, located the inner bezel edge of the sapphire,
 * then verified by overlaying the projected circle on captures (docs/visual-review/iris/). See DECISION_LOG.
 */
export const ORIGIN_DESKTOP_SIZE: Size = { w: 1920, h: 1080 };
export const SAPPHIRE_ORIGIN_DESKTOP: Circle = { x: 1360, y: 600, r: 325 };

export const ORIGIN_PORTRAIT_SIZE: Size = { w: 900, h: 1600 };
export const SAPPHIRE_ORIGIN_PORTRAIT: Circle = { x: 465, y: 1065, r: 273 };

export const HEART_SIZE: Size = { w: 1600, h: 1000 };

/** Pin lengths in viewport heights (desktop / mobile). */
export const PIN = {
  iris: { desktop: 1.2, mobile: 0.9 },
  heart: { desktop: 1.8, mobile: 1.4 },
  craftPerPlate: { desktop: 0.7, mobile: 0.6 },
  /** Extra pin after the four plates: the pull-back into Precision. */
  craftBridge: { desktop: 0.8, mobile: 0.7 },
  precision: { desktop: 2.6, mobile: 2.0 },
  finale: { desktop: 1.0, mobile: 1.0 },
} as const;
