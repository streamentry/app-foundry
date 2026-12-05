/**
 * UnitMinute palette: cool rose-grey and raspberry. Status colours are always paired with a word and a
 * symbol. Every text/background pair is contrast tested in tests/palette.test.mjs.
 */
export interface UnitPalette {
  readonly canvas: string;
  readonly panel: string;
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines and rules (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  /** Units counted, claims paid. */
  readonly counted: string;
  /** Below the 8-minute threshold, appeal dates close by. */
  readonly belowThreshold: string;
  readonly denied: string;
  readonly closed: string;
  /** Six muted tints for dial wedges. Each is paired with a legend label, so colour is never the only signal. */
  readonly tint1: string;
  readonly tint2: string;
  readonly tint3: string;
  readonly tint4: string;
  readonly tint5: string;
  readonly tint6: string;
}

export const LIGHT: UnitPalette = {
  canvas: '#F4F1F3', panel: '#FFFFFF', well: '#E9E2E6', ink: '#1A1418', muted: '#574B53', rule: '#DACFD5',
  accent: '#A3245A', onAccent: '#FFFFFF', counted: '#1E6B3A', belowThreshold: '#8A5A00', denied: '#AE2328', closed: '#5E6670',
  tint1: '#B03A6B', tint2: '#2A7F87', tint3: '#A06E0A', tint4: '#6A52B3', tint5: '#3E8A4F', tint6: '#5B7390',
};

export const DARK: UnitPalette = {
  canvas: '#130F12', panel: '#1C171A', well: '#282026', ink: '#F4EEF1', muted: '#BBAEB5', rule: '#3A2F36',
  accent: '#FF9EC4', onAccent: '#3A0A20', counted: '#7FD19A', belowThreshold: '#F0C070', denied: '#FF9C9C', closed: '#A8B0B8',
  tint1: '#F07AA8', tint2: '#5CC3CB', tint3: '#E3B04B', tint4: '#A998F0', tint5: '#79C58A', tint6: '#8FB0D4',
};

export const TINT_KEYS = ['tint1', 'tint2', 'tint3', 'tint4', 'tint5', 'tint6'] as const;
