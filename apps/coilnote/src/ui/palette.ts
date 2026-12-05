/**
 * CoilNote palette: "the manifold, on paper". A cool paper canvas with near-black ink; the low side is blue and
 * the high side is red, echoing the gauge set. Green and amber only ever accompany the words WITHIN TARGET,
 * HIGH or LOW, so status is never colour alone. Contrast is unit tested.
 */
export interface CoilPalette {
  /** Screen background. */
  readonly canvas: string;
  /** Raised gauge panels and inputs. */
  readonly panel: string;
  /** Recessed readout wells. */
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines (decorative, not text). */
  readonly rule: string;
  /** Low-side rule and text. */
  readonly low: string;
  /** High-side rule and text. */
  readonly high: string;
  readonly within: string;
  readonly outside: string;
  readonly accent: string;
  readonly onAccent: string;
}

export const LIGHT: CoilPalette = {
  canvas: '#EEF2F5',
  panel: '#FFFFFF',
  well: '#E1E8EE',
  ink: '#0D1620',
  muted: '#4A5866',
  rule: '#C3CED8',
  low: '#0A5DA8',
  high: '#B0262D',
  within: '#1D6B3F',
  outside: '#8C4A00',
  accent: '#0A5DA8',
  onAccent: '#FFFFFF',
};

export const DARK: CoilPalette = {
  canvas: '#0B1118',
  panel: '#141D27',
  well: '#1C2733',
  ink: '#EAF0F6',
  muted: '#A9B6C3',
  rule: '#2D3B4A',
  low: '#7DB7F0',
  high: '#FF9B9F',
  within: '#7ED7A0',
  outside: '#FFB86B',
  accent: '#7DB7F0',
  onAccent: '#06121F',
};
