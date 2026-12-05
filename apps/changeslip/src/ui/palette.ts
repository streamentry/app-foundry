/**
 * ChangeSlip palette: carbon-copy yellow paper and graphite ink. Status colours only support the status
 * word printed next to them; they are never the only signal. Contrast is unit tested.
 */
export interface SlipPalette {
  /** Screen background. */
  readonly canvas: string;
  /** The slip paper and ledger rows. */
  readonly panel: string;
  /** Recessed wells and table header bands. */
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines and the torn-edge dashes (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly approved: string;
  readonly pending: string;
  readonly rejected: string;
  readonly void: string;
}

export const LIGHT: SlipPalette = {
  canvas: '#F7F3E3',
  panel: '#FFFBEA',
  well: '#EDE6CC',
  ink: '#24211A',
  muted: '#5A5446',
  rule: '#D3CAA8',
  accent: '#6B4E16',
  onAccent: '#FFFFFF',
  approved: '#1E6B3A',
  pending: '#5A5446',
  rejected: '#AE2328',
  void: '#6A5F55',
};

export const DARK: SlipPalette = {
  canvas: '#15130D',
  panel: '#1F1C14',
  well: '#2A261B',
  ink: '#F3EDD8',
  muted: '#BCB49C',
  rule: '#3E3827',
  accent: '#E2BE6E',
  onAccent: '#1A1404',
  approved: '#7FD19A',
  pending: '#BCB49C',
  rejected: '#FF9C9C',
  void: '#B3A898',
};
