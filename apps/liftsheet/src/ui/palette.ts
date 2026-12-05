/**
 * LiftSheet palette: garage-wall indigo with traffic-state colours. OK, WATCH and FIX always carry a symbol and a
 * word beside the colour, never the colour alone. Contrast is unit tested.
 */
export interface LiftPalette {
  /** Screen background. */
  readonly canvas: string;
  /** Cards and rows. */
  readonly panel: string;
  /** Recessed wells, the segmented track and header tiles. */
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  /** Text on an accent or state fill. */
  readonly onAccent: string;
  readonly ok: string;
  readonly watch: string;
  readonly fix: string;
  readonly declined: string;
}

export const LIGHT: LiftPalette = {
  canvas: '#EDEFF2',
  panel: '#FFFFFF',
  well: '#DFE3E9',
  ink: '#12161C',
  muted: '#454D5A',
  rule: '#CDD2DA',
  accent: '#2F3E9E',
  onAccent: '#FFFFFF',
  ok: '#1E6B3A',
  watch: '#8A5A00',
  fix: '#AE2328',
  declined: '#5E6670',
};

export const DARK: LiftPalette = {
  canvas: '#0F1217',
  panel: '#171B22',
  well: '#212733',
  ink: '#EDEFF4',
  muted: '#A9B1C0',
  rule: '#2F3644',
  accent: '#9DB0FF',
  onAccent: '#0B1030',
  ok: '#7FD19A',
  watch: '#F0C070',
  fix: '#FF9C9C',
  declined: '#A8B0B8',
};
