export const IRIS_ZOOM = 0.35; // hero poster scales 1 -> 1.35 around the sapphire

/** Poster zoom at progress p (linear, so the 50% frame is analytically known). */
export const irisZoom = (p: number) => 1 + IRIS_ZOOM * clamp01(p);
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - (1 - t) ** 2;
const easeIn = (t: number) => t * t;

/**
 * Iris radius in viewport px. At p = 0.5 it equals the sapphire's on-screen radius (rs * zoom(0.5)),
 * which is the acceptance anchor (S-iris: edge within 1.5% of viewport width of the bezel).
 * Reaches `rmax` (covers viewport) at p = 1.
 */
export function irisRadius(p: number, rs: number, rmax: number): number {
  const q = clamp01(p);
  const mid = rs * irisZoom(0.5);
  if (q <= 0.5) return mid * easeOut(q / 0.5);
  const target = Math.max(rmax, mid);
  return mid + (target - mid) * easeIn((q - 0.5) / 0.5);
}
