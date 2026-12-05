/**
 * BorderBook palette: parchment and stamp-ink violet. Status colours are always paired with a word and a
 * symbol, and place fills use patterns plus a code, never hue alone. Every text/background pair is contrast
 * tested in tests/palette.test.mjs.
 */
export interface BorderPalette {
  readonly canvas: string;
  readonly panel: string;
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines, perforations and unfilled gauge arcs (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly within: string;
  readonly near: string;
  readonly over: string;
  readonly planned: string;
}

export const LIGHT: BorderPalette = {
  canvas: '#F4EFE6', panel: '#FFFDF8', well: '#ECE5D9', ink: '#1E1A16', muted: '#59504A', rule: '#DCD2C2',
  accent: '#4A3A8F', onAccent: '#FFFFFF', within: '#1E6B3A', near: '#8A5A00', over: '#AE2328', planned: '#5E6670',
};

export const DARK: BorderPalette = {
  canvas: '#13110E', panel: '#1C1915', well: '#27231D', ink: '#F2EDE4', muted: '#B5ACA0', rule: '#383229',
  accent: '#BDB0F5', onAccent: '#1A1240', within: '#7FD19A', near: '#F0C070', over: '#FF9C9C', planned: '#A8B0B8',
};
