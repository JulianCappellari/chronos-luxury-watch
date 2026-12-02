/**
 * object-position (focal point) per craft plate, used by the 4:3 mobile crop.
 * Verified by opening each plate and checking the relevant detail stays inside the crop (see visual-review/f4-02).
 */
export const PLATE_FOCUS = {
  crown: [0.5, 0.5],
  bezel: [0.5, 0.5],
  hands: [0.5, 0.5],
  strap: [0.5, 0.5],
} as const satisfies Record<string, readonly [number, number]>;
