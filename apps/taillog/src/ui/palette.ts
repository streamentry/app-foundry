/**
 * TailLog palette: navy panel and runway white. Ink on cool grey-white; one instrument blue for actions;
 * green, amber and red only for due status, and status is always also written in words.
 * Contrast is unit tested for every text and background pair in both themes.
 */
export interface TailPalette {
  /** Screen background. */
  readonly canvas: string;
  /** Raised panels and logbook rows. */
  readonly panel: string;
  /** Recessed readout wells and table header band. */
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines and the logbook grid (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly ok: string;
  readonly soon: string;
  readonly overdue: string;
}

export const LIGHT: TailPalette = {
  canvas: '#F1F3F7',
  panel: '#FFFFFF',
  well: '#E2E7EF',
  ink: '#0B1A2E',
  muted: '#4A5869',
  rule: '#C4CDD9',
  accent: '#1F4E8C',
  onAccent: '#FFFFFF',
  ok: '#1E6B3A',
  soon: '#8A4B00',
  overdue: '#AE2328',
};

export const DARK: TailPalette = {
  canvas: '#08111D',
  panel: '#0F1B2B',
  well: '#172538',
  ink: '#E9EEF6',
  muted: '#A8B5C6',
  rule: '#2A3A50',
  accent: '#8FB6EC',
  onAccent: '#061325',
  ok: '#7FD19A',
  soon: '#FFBA73',
  overdue: '#FF9C9C',
};
