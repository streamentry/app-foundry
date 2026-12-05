/**
 * AmpBench palette: bench amber on graphite. A warm paper canvas with near-black ink in light mode, graphite with
 * parchment ink in dark mode. Amber is the one accent; green and red appear only with the words
 * "WITHIN YOUR LIMIT" / "OVER YOUR LIMIT" beside them, never alone. Contrast is unit tested.
 */
export interface BenchPalette {
  /** Screen background (the notebook page). */
  readonly canvas: string;
  /** Raised panels. */
  readonly panel: string;
  /** Recessed wells and the ruled working area. */
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairline rules (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly ok: string;
  readonly over: string;
}

export const LIGHT: BenchPalette = {
  canvas: '#F2F0EA',
  panel: '#FFFFFF',
  well: '#E6E2D8',
  ink: '#16140F',
  muted: '#55504A',
  rule: '#CCC6B9',
  accent: '#8A5A00',
  onAccent: '#FFFFFF',
  ok: '#1E6B3A',
  over: '#AE2328',
};

export const DARK: BenchPalette = {
  canvas: '#12110E',
  panel: '#1C1A16',
  well: '#26231E',
  ink: '#F2EEE4',
  muted: '#B9B2A6',
  rule: '#3D3931',
  accent: '#F2B33D',
  onAccent: '#1A1200',
  ok: '#7FD19A',
  over: '#FF9C9C',
};
