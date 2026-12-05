/**
 * CareLedger palette: lilac-grey paper and plum. Status colours are always paired with a word and a symbol.
 * Every text/background pair is contrast tested in tests/palette.test.mjs.
 */
export interface LedgerPalette {
  readonly canvas: string;
  readonly panel: string;
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines and rules (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly settled: string;
  readonly waiting: string;
  readonly question: string;
  readonly void: string;
}

export const LIGHT: LedgerPalette = {
  canvas: '#F3F0F5', panel: '#FFFFFF', well: '#E7E1EC', ink: '#1C1620', muted: '#574D5F', rule: '#D8D0DE',
  accent: '#6B3A7D', onAccent: '#FFFFFF', settled: '#1E6B3A', waiting: '#8A5A00', question: '#AE2328', void: '#5E6670',
};

export const DARK: LedgerPalette = {
  canvas: '#141016', panel: '#1D1820', well: '#28212C', ink: '#F1ECF4', muted: '#B6AABD', rule: '#3A3040',
  accent: '#D8B4EA', onAccent: '#2A1033', settled: '#7FD19A', waiting: '#F0C070', question: '#FF9C9C', void: '#A8B0B8',
};
