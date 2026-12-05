/**
 * PitchSquare palette: blueprint paper. Warm drafting paper with ink-blue lines in light mode, and a
 * night-drafting blue in dark mode. One accent for actions and links, one warm amber for warnings and
 * destructive actions. Status is always written in words too. Contrast is unit tested.
 */
export interface PitchPalette {
  /** Screen background. */
  readonly canvas: string;
  /** Raised takeoff rows and the summary block. */
  readonly panel: string;
  /** Recessed wells and table header bands. */
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines and ruled lines (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  /** Totals text. */
  readonly total: string;
  readonly warn: string;
  readonly onAccent: string;
}

export const LIGHT: PitchPalette = {
  canvas: '#F3EFE6',
  panel: '#FFFDF8',
  well: '#E7E0D2',
  ink: '#1E2A33',
  muted: '#4E5A63',
  rule: '#CDC4B3',
  accent: '#2F5D7C',
  total: '#1E2A33',
  warn: '#8A4B00',
  onAccent: '#FFFFFF',
};

export const DARK: PitchPalette = {
  canvas: '#10161B',
  panel: '#18212A',
  well: '#202C36',
  ink: '#ECE6DA',
  muted: '#AEB8C0',
  rule: '#33414D',
  accent: '#8EC0E4',
  total: '#ECE6DA',
  warn: '#FFB870',
  onAccent: '#0A1824',
};
