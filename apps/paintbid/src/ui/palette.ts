/**
 * PaintBid palette: drop-cloth canvas and deep teal ink. Status colours only support the status word and
 * symbol printed beside them; they are never the only signal. Contrast is unit tested.
 */
export interface BidPalette {
  readonly canvas: string;
  readonly panel: string;
  /** Recessed wells, bar tracks and the room pictogram. */
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines and the pinned bar's top rule. */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly accepted: string;
  readonly sent: string;
  readonly declined: string;
  readonly void: string;
}

export const LIGHT: BidPalette = {
  canvas: '#F4F1EA', panel: '#FFFFFF', well: '#E8E4DA', ink: '#1B1A17', muted: '#57534A', rule: '#D8D3C6',
  accent: '#1F5F7A', onAccent: '#FFFFFF', accepted: '#1E6B3A', sent: '#8A5A00', declined: '#AE2328', void: '#5E6670',
};

export const DARK: BidPalette = {
  canvas: '#12110F', panel: '#1B1A17', well: '#26241F', ink: '#F1EEE6', muted: '#B3AE9F', rule: '#38352D',
  accent: '#8CCBE3', onAccent: '#08202B', accepted: '#7FD19A', sent: '#F0C070', declined: '#FF9C9C', void: '#A8B0B8',
};
