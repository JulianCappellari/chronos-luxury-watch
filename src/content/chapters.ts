export type ChapterId = 'origin' | 'heart' | 'craft' | 'precision' | 'configurator' | 'finale';

export interface Chapter {
  id: ChapterId;
  index: 1 | 2 | 3 | 4 | 5 | 6;
  anchor: string; // element id, also the URL hash
  short: string; // index label
  name: string; // overline-style name
  tone: 'obsidian' | 'graphite' | 'warm';
  refreshPriority: number; // larger = computed first (visual order, descending)
}

export const CHAPTERS: readonly Chapter[] = [
  { id: 'origin', index: 1, anchor: 'the-origin', short: 'Origin', name: 'The Origin', tone: 'obsidian', refreshPriority: 60 },
  { id: 'heart', index: 2, anchor: 'heart-of-time', short: 'Heart', name: 'The Heart of Time', tone: 'graphite', refreshPriority: 50 },
  { id: 'craft', index: 3, anchor: 'crafted-to-perfection', short: 'Craft', name: 'Crafted to Perfection', tone: 'obsidian', refreshPriority: 40 },
  { id: 'precision', index: 4, anchor: 'beyond-precision', short: 'Precision', name: 'Beyond Precision', tone: 'graphite', refreshPriority: 30 },
  { id: 'configurator', index: 5, anchor: 'make-time-yours', short: 'Configure', name: 'Make Time Yours', tone: 'obsidian', refreshPriority: 20 },
  { id: 'finale', index: 6, anchor: 'final-moment', short: 'Finale', name: 'The Final Moment', tone: 'warm', refreshPriority: 10 },
] as const;

export const chapterByAnchor = (anchor: string) => CHAPTERS.find((c) => c.anchor === anchor);
