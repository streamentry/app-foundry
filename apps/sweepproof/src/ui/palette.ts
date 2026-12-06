/**
 * SweepProof palette: clean teal and slate. Teal is reserved for the primary action; green, amber,
 * red, blue and grey carry the visit states and are always paired with a word and a symbol.
 * Contrast is unit tested.
 */
export interface SweepPalette {
  readonly canvas: string;
  readonly panel: string;
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly done: string;
  readonly issue: string;
  readonly missed: string;
  readonly expected: string;
  readonly void: string;
}

export const LIGHT: SweepPalette = {
  canvas: '#EEF3F2', panel: '#FFFFFF', well: '#DDE7E5', ink: '#13201F', muted: '#465857', rule: '#C9D6D4',
  accent: '#0F6B63', onAccent: '#FFFFFF', done: '#1E6B3A', issue: '#8A5A00', missed: '#AE2328', expected: '#2F3E9E', void: '#5E6670',
};

export const DARK: SweepPalette = {
  canvas: '#0D1514', panel: '#142120', well: '#1E302E', ink: '#E8F1F0', muted: '#9FB5B2', rule: '#2B403E',
  accent: '#7FD6CB', onAccent: '#052420', done: '#7FD19A', issue: '#F0C070', missed: '#FF9C9C', expected: '#9DB0FF', void: '#A8B0B8',
};
