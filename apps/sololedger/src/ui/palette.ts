/**
 * SoloLedger palette: pale ledger-green paper, black ink and a red margin rule (decorative only). Status colours are
 * always paired with a word or a symbol. Every text/background pair is contrast tested in tests/palette.test.mjs.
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
  readonly income: string;
  readonly expense: string;
  readonly taxDue: string;
  readonly void: string;
  /** The red margin rule beside the dates. Decorative, never carries meaning. */
  readonly marginRule: string;
}

export const LIGHT: LedgerPalette = {
  canvas: '#F1F4EE', panel: '#FCFDF9', well: '#E3EADD', ink: '#161A16', muted: '#4B544A', rule: '#C9D6C3', accent: '#1F2A24', onAccent: '#FFFFFF',
  income: '#1E6B3A', expense: '#8A3B12', taxDue: '#8A5A00', void: '#5E6670', marginRule: '#C4473A',
};

export const DARK: LedgerPalette = {
  canvas: '#0F130F', panel: '#171C17', well: '#212820', ink: '#ECF1E8', muted: '#A9B5A5', rule: '#2F392D', accent: '#EBD9A6', onAccent: '#221A05',
  income: '#7FD19A', expense: '#FFB38A', taxDue: '#F0C070', void: '#A8B0B8', marginRule: '#8C3A30',
};
