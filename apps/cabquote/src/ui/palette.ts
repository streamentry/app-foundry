/**
 * CabQuote palette: warm graphite and safety orange, tuned for sun and gloves. Status colours are always
 * paired with a word and a symbol. Every text/background pair is contrast tested in tests/palette.test.mjs.
 */
export interface CabPalette {
  readonly canvas: string;
  readonly panel: string;
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines and rules (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly paid: string;
  readonly owed: string;
  readonly declined: string;
  readonly void: string;
}

export const LIGHT: CabPalette = {
  canvas: '#F1F2F0', panel: '#FFFFFF', well: '#E4E6E3', ink: '#14181C', muted: '#4C555D', rule: '#D5D9DC',
  accent: '#A83F00', onAccent: '#FFFFFF', paid: '#1E6B3A', owed: '#8A5A00', declined: '#AE2328', void: '#5E6670',
};

export const DARK: CabPalette = {
  canvas: '#101417', panel: '#181D21', well: '#222A2F', ink: '#EEF1F2', muted: '#AAB3B9', rule: '#323B41',
  accent: '#FF9A57', onAccent: '#1B0F05', paid: '#7FD19A', owed: '#F0C070', declined: '#FF9C9C', void: '#A8B0B8',
};
