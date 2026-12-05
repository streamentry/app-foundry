/**
 * HoistLog palette: machine-room green and brass. Status is always also written in words, never colour
 * alone. Every text/background pair is contrast tested in tests/palette.test.mjs.
 */
export interface HoistPalette {
  /** Screen background. */
  readonly canvas: string;
  /** Raised panels and rows. */
  readonly panel: string;
  /** Recessed wells and table bands. */
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly ok: string;
  readonly due: string;
  readonly overdue: string;
  readonly finding: string;
}

export const LIGHT: HoistPalette = {
  canvas: '#F0F0EA',
  panel: '#FFFFFF',
  well: '#E3E3D9',
  ink: '#1A1D16',
  muted: '#50554A',
  rule: '#C8C9BC',
  accent: '#4F6B2A',
  onAccent: '#FFFFFF',
  ok: '#1E6B3A',
  due: '#8A4B00',
  overdue: '#AE2328',
  finding: '#7A3E9D',
};

export const DARK: HoistPalette = {
  canvas: '#10120D',
  panel: '#191C14',
  well: '#23271C',
  ink: '#EEF0E6',
  muted: '#B5B9A9',
  rule: '#373C2D',
  accent: '#B9D48A',
  onAccent: '#141A08',
  ok: '#7FD19A',
  due: '#FFBA73',
  overdue: '#FF9C9C',
  finding: '#D7A8F2',
};
