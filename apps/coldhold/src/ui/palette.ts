/**
 * ColdHold palette: ice and ember. Cool blue for cold units and the accent, ember for hot units, and
 * green, red and amber for OK, OUT OF RANGE and DUE. Status is always also written in words.
 */
export interface HoldPalette {
  readonly canvas: string;
  readonly panel: string;
  /** Recessed wells, the band scale track and keypad keys. */
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines (decorative, not text). */
  readonly rule: string;
  readonly cold: string;
  readonly hot: string;
  readonly ok: string;
  readonly out: string;
  readonly due: string;
  readonly accent: string;
  readonly onAccent: string;
}

export const LIGHT: HoldPalette = {
  canvas: '#EEF3F8',
  panel: '#FFFFFF',
  well: '#DEE7F0',
  ink: '#101B26',
  muted: '#475665',
  rule: '#C2CEDA',
  cold: '#0F5B8F',
  hot: '#A33A12',
  ok: '#1E6B3A',
  out: '#AE2328',
  due: '#8A4B00',
  accent: '#0F5B8F',
  onAccent: '#FFFFFF',
};

export const DARK: HoldPalette = {
  canvas: '#0A1119',
  panel: '#121C27',
  well: '#1A2634',
  ink: '#E8EFF6',
  muted: '#A6B4C2',
  rule: '#2B3A4B',
  cold: '#82BCEB',
  hot: '#FFA27E',
  ok: '#7FD19A',
  out: '#FF9C9C',
  due: '#FFBA73',
  accent: '#82BCEB',
  onAccent: '#061424',
};
