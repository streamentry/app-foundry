/**
 * DryTrace palette: teal water on dry sand. Wet blue, dry green and stale amber are always paired with a
 * written status word, never colour alone. Contrast is unit tested (4.5:1 for text, 3:1 for graphics).
 */
export interface DryPalette {
  /** Screen background. */
  readonly canvas: string;
  /** Raised cards and rows. */
  readonly panel: string;
  /** Recessed wells, sparkline backgrounds and table header bands. */
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  /** Drying: reading above goal and read today. */
  readonly wet: string;
  /** At goal. */
  readonly dry: string;
  /** Not read today, or no goal yet. */
  readonly stale: string;
  /** Errors and destructive actions. */
  readonly danger: string;
}

export const LIGHT: DryPalette = {
  canvas: '#EDF4F3',
  panel: '#FFFFFF',
  well: '#DDEAE8',
  ink: '#0F2224',
  muted: '#465B5D',
  rule: '#BFD3D1',
  accent: '#0B6E6E',
  onAccent: '#FFFFFF',
  wet: '#0B5C8A',
  dry: '#1E6B3A',
  stale: '#8A4B00',
  danger: '#A8231F',
};

export const DARK: DryPalette = {
  canvas: '#0A1415',
  panel: '#122021',
  well: '#1A2B2D',
  ink: '#E6F2F1',
  muted: '#A6BDBC',
  rule: '#2B4042',
  accent: '#6FD3CF',
  onAccent: '#032222',
  wet: '#86C3EE',
  dry: '#82D6A0',
  stale: '#FFBA73',
  danger: '#FF8F86',
};
