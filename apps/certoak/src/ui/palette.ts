/**
 * CertOak palette: precision instrument panel. Graphite ink on cool slate, one signal blue for
 * progress, amber for "behind pace", red for "ended short", green for "target reached".
 * Status is always also written in words, never colour alone. Contrast is unit tested.
 */
export interface OakPalette {
  /** Screen background. */
  readonly canvas: string;
  /** Raised instrument panels and ledger rows. */
  readonly panel: string;
  /** Recessed readout wells and table header band. */
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines and table rules (decorative, not text). */
  readonly rule: string;
  /** Unfilled gauge ticks (decorative). */
  readonly track: string;
  readonly signal: string;
  readonly onSignal: string;
  readonly complete: string;
  readonly behind: string;
  readonly ended: string;
}

export const LIGHT: OakPalette = {
  canvas: '#E9EDF0',
  panel: '#FBFCFD',
  well: '#DEE4E9',
  ink: '#0E1821',
  muted: '#46525E',
  rule: '#BFC9D2',
  track: '#C9D2DA',
  signal: '#0B5C8A',
  onSignal: '#FFFFFF',
  complete: '#1C6B3C',
  behind: '#8C4500',
  ended: '#AE2328',
};

export const DARK: OakPalette = {
  canvas: '#0A1016',
  panel: '#121B23',
  well: '#0D151C',
  ink: '#E8EEF2',
  muted: '#A2B2BF',
  rule: '#28363F',
  track: '#25323C',
  signal: '#5CC8FF',
  onSignal: '#04121C',
  complete: '#72DB9C',
  behind: '#FFB547',
  ended: '#FF8C84',
};
