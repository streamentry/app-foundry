/**
 * BidWalk palette: sage paper and forest green. Status colours only support the status word printed next
 * to them; they are never the only signal. Contrast is unit tested.
 */
export interface WalkPalette {
  /** Screen background. */
  readonly canvas: string;
  /** Room cards and rows. */
  readonly panel: string;
  /** Recessed wells and gauge tracks. */
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  /** Within allowance, accepted. */
  readonly within: string;
  /** Over allowance, declined. */
  readonly over: string;
  /** Draft and presented. */
  readonly pending: string;
  readonly void: string;
}

export const LIGHT: WalkPalette = {
  canvas: '#EFF2EC',
  panel: '#FAFBF8',
  well: '#E0E6DA',
  ink: '#172018',
  muted: '#4A5648',
  rule: '#CBD3C4',
  accent: '#2D6A4F',
  onAccent: '#FFFFFF',
  within: '#1E6B3A',
  over: '#AE2328',
  pending: '#8A5A00',
  void: '#5E6670',
};

export const DARK: WalkPalette = {
  canvas: '#101511',
  panel: '#171D18',
  well: '#212A22',
  ink: '#EAF0E8',
  muted: '#A8B5A5',
  rule: '#303A31',
  accent: '#8FD2AE',
  onAccent: '#0B1A10',
  within: '#7FD19A',
  over: '#FF9C9C',
  pending: '#F0C070',
  void: '#A8B0B8',
};
