export const MOTION = {
  duration: { instant: 0.12, quick: 0.24, base: 0.48, slow: 0.9, cinematic: 1.6 },
  ease: { enter: 'power3.out', exit: 'power2.in', move: 'power2.inOut', title: 'expo.out', linear: 'none' },
  stagger: { lines: 0.12, items: 0.06 },
  scrub: { default: 0.6, plates: 0.5 },
  distance: { rise: 24, parallax: 0.15 },
} as const;

export type DurationToken = keyof typeof MOTION.duration;
