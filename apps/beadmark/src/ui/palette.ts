/**
 * BeadMark palette: steel and stamp ink. Status is always also written in words, never colour alone.
 * Every text/background pair is contrast tested in tests/palette.test.mjs.
 */
export interface BeadPalette {
  readonly canvas: string;
  /** Tickets and rows. */
  readonly panel: string;
  /** Recessed wells and bar tracks. */
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines and perforations (decorative). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly accept: string;
  readonly reject: string;
  readonly soon: string;
}

export const LIGHT: BeadPalette = {
  canvas: '#ECEDEE',
  panel: '#FFFFFF',
  well: '#DFE2E5',
  ink: '#15181B',
  muted: '#4B535B',
  rule: '#C3C8CD',
  accent: '#3D4B57',
  onAccent: '#FFFFFF',
  accept: '#1E6B3A',
  reject: '#AE2328',
  soon: '#8A4B00',
};

export const DARK: BeadPalette = {
  canvas: '#0F1113',
  panel: '#181B1E',
  well: '#22262A',
  ink: '#ECEEF0',
  muted: '#B0B7BE',
  rule: '#353B41',
  accent: '#AFC2D3',
  onAccent: '#0D1720',
  accept: '#7FD19A',
  reject: '#FF9C9C',
  soon: '#FFBA73',
};
