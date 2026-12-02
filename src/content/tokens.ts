/** Color tokens (mirrors @theme in globals.css). The contrast test validates the pairs actually used. */
export const COLORS = {
  obsidian: '#080A0D',
  graphite: '#191D23',
  gunmetal: '#353C45',
  titanium: '#969FA8',
  champagne: '#C9A574',
  ivory: '#EEE8DA',
  ruby: '#773444',
} as const;

export interface ContrastPair {
  fg: keyof typeof COLORS;
  bg: keyof typeof COLORS;
  use: string;
  min: number; // 4.5 text, 3 UI/focus
}

export const CONTRAST_PAIRS: ContrastPair[] = [
  { fg: 'ivory', bg: 'obsidian', use: 'headings and body', min: 4.5 },
  { fg: 'ivory', bg: 'graphite', use: 'body on technical chapters', min: 4.5 },
  { fg: 'titanium', bg: 'obsidian', use: 'secondary text', min: 4.5 },
  { fg: 'titanium', bg: 'graphite', use: 'secondary text on graphite', min: 4.5 },
  { fg: 'champagne', bg: 'obsidian', use: 'accent text and active index', min: 4.5 },
  { fg: 'champagne', bg: 'graphite', use: 'accent on graphite', min: 4.5 },
  { fg: 'champagne', bg: 'obsidian', use: 'focus ring', min: 3 },
  { fg: 'champagne', bg: 'graphite', use: 'focus ring on graphite', min: 3 },
  { fg: 'obsidian', bg: 'champagne', use: 'text on accent button', min: 4.5 },
];
