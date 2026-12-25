/** DESIGN.md, "Colour". The table there and this file are compared by a test. */
export type Palette = {
  readonly film: string;
  readonly sheet: string;
  readonly ink: string;
  readonly soft: string;
  readonly line: string;
  readonly press: string;
  readonly glass: string;
  readonly etched: string;
  readonly chalk: string;
  readonly onchalk: string;
  readonly warn: string;
  readonly good: string;
  /** Tones of the strings, for a mark on the sheet colour. */
  readonly tones: readonly string[];
};

export const day: Palette = {
  film: '#E9EFF1',
  sheet: '#F8FBFC',
  ink: '#10262F',
  soft: '#4B626C',
  line: '#B9C8CE',
  press: '#D9E3E7',
  glass: '#12303D',
  etched: '#EAF6FA',
  chalk: '#B4450B',
  onchalk: '#FFFFFF',
  warn: '#8A5200',
  good: '#1D6247',
  tones: ['#1F5FBF', '#8A2D8F', '#1E6B3A', '#A8380F', '#0B6A78', '#6B4E00'],
};
export const night: Palette = {
  film: '#0B1418',
  sheet: '#152127',
  ink: '#E6F0F3',
  soft: '#9FB4BD',
  line: '#34464E',
  press: '#22323A',
  glass: '#2F6C84',
  etched: '#F2FBFE',
  chalk: '#FF9A5C',
  onchalk: '#2A0F00',
  warn: '#F0B45A',
  good: '#7FCFA9',
  tones: ['#8DB8FF', '#E39BE8', '#86D49B', '#FF9F7A', '#6FD0DF', '#E0BE5A'],
};

export const MARKS = [
  'markCircle',
  'markTriangle',
  'markSquare',
  'markDiamond',
  'markHexagon',
  'markStar',
  'markPentagon',
] as const;
export type Mark = (typeof MARKS)[number];

/** Six tones against seven shapes: no two of the first 42 strings look alike. */
export const looks = (
  p: Palette,
  look: number,
): { readonly tone: string; readonly mark: Mark } => ({
  tone: p.tones[look % p.tones.length] ?? p.ink,
  mark: MARKS[look % MARKS.length] ?? 'markCircle',
});
