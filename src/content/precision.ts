/**
 * Exploded-view stages (RF-05). `frame` = index in sequences/layers (20 frames, timeSeconds 0..3.125) where the part
 * has reached its separation; `anchor` = part position in frame coordinates (0..1 of 960x540), `slot` = label position.
 * Values measured on the frames (docs/visual-review/f4-03) and corrected against captures.
 */
export interface PrecisionStage {
  id: string;
  frame: number;
  /** Part position at its stage frame and at the last frame (parts keep drifting while the scroll continues). */
  anchor: [number, number];
  anchorEnd: [number, number];
  slot: [number, number];
}

/** Positions read off grid overlays of frames 8/11/13/15/17/19 (docs/visual-review/f4-03). */
export const PRECISION_STAGES: readonly PrecisionStage[] = [
  { id: 'sapphire-front', frame: 8, anchor: [0.34, 0.375], anchorEnd: [0.165, 0.72], slot: [0.12, 0.93] },
  { id: 'hands', frame: 11, anchor: [0.32, 0.49], anchorEnd: [0.273, 0.514], slot: [0.27, 0.82] },
  { id: 'dial', frame: 13, anchor: [0.38, 0.4], anchorEnd: [0.36, 0.44], slot: [0.36, 0.1] },
  { id: 'calibre', frame: 15, anchor: [0.5, 0.51], anchorEnd: [0.484, 0.514], slot: [0.5, 0.9] },
  { id: 'case', frame: 17, anchor: [0.53, 0.33], anchorEnd: [0.523, 0.31], slot: [0.68, 0.08] },
  { id: 'sapphire-back', frame: 19, anchor: [0.72, 0.22], anchorEnd: [0.72, 0.22], slot: [0.88, 0.14] },
] as const;

export const SEQUENCE_FRAMES = 20;

/** Scroll progress (0..1) at which a stage becomes active. */
export const stageProgress = (i: number) => PRECISION_STAGES[i]!.frame / (SEQUENCE_FRAMES - 1);

/** Active stage for a progress value: the last stage whose frame has been reached; -1 before the first. */
export function stageForProgress(p: number): number {
  let active = -1;
  for (let i = 0; i < PRECISION_STAGES.length; i++) {
    if (p * (SEQUENCE_FRAMES - 1) >= PRECISION_STAGES[i]!.frame - 0.5) active = i;
  }
  return active;
}

/** Anchor of a stage's part at a fractional frame index (linear drift from its stage frame to the last frame). */
export function anchorAt(stage: number, frame: number): [number, number] {
  const st = PRECISION_STAGES[stage]!;
  const last = SEQUENCE_FRAMES - 1;
  const t = st.frame >= last ? 1 : Math.min(1, Math.max(0, (frame - st.frame) / (last - st.frame)));
  return [st.anchor[0] + (st.anchorEnd[0] - st.anchor[0]) * t, st.anchor[1] + (st.anchorEnd[1] - st.anchor[1]) * t];
}
