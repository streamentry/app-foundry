/**
 * ScaleRota palette: terrarium under a basking lamp. Deep vivarium-glass green label strips,
 * warm lamp-glow canvas, amber heat for "feeding day", ember for "past feeding day".
 * Status is always also written in words, never colour alone. Contrast is unit tested.
 */
export interface ScalePalette {
  /** Screen background: warm lamp glow (light) or night enclosure (dark). */
  readonly canvas: string;
  /** Tile / card surface. */
  readonly tile: string;
  /** Enclosure label strip across the top of each tile. */
  readonly band: string;
  /** Text on the label strip. */
  readonly onBand: string;
  /** Secondary text on the label strip (enclosure code). */
  readonly bandMuted: string;
  readonly ink: string;
  readonly muted: string;
  readonly rule: string;
  /** Foliage accent for primary actions and links. */
  readonly accent: string;
  readonly onAccent: string;
  /** Basking-lamp amber: decorative glow only, never text on light surfaces. */
  readonly lamp: string;
  readonly overdue: string;
  readonly today: string;
  readonly upcoming: string;
  /** Tint behind banners, quick-action bar and the undo snackbar. */
  readonly tint: string;
  /** Undo snackbar surface and its text. */
  readonly snack: string;
  readonly onSnack: string;
  readonly snackAction: string;
}

export const LIGHT: ScalePalette = {
  canvas: '#FBF0DA',
  tile: '#FFFBF3',
  band: '#16362E',
  onBand: '#FFF1D2',
  bandMuted: '#F3C46A',
  ink: '#1B2621',
  muted: '#56605A',
  rule: '#E4D2AC',
  accent: '#1E5B4A',
  onAccent: '#FFFFFF',
  lamp: '#F2A73A',
  overdue: '#A3341A',
  today: '#875000',
  upcoming: '#1E5B4A',
  tint: '#F5E6C6',
  snack: '#16362E',
  onSnack: '#FFF1D2',
  snackAction: '#F3C46A',
};

export const DARK: ScalePalette = {
  canvas: '#0E1714',
  tile: '#16231E',
  band: '#24473C',
  onBand: '#FFF1D2',
  bandMuted: '#F3C46A',
  ink: '#F2EBDC',
  muted: '#B7C1B9',
  rule: '#2F423A',
  accent: '#F2B85A',
  onAccent: '#1C1406',
  lamp: '#F2A73A',
  overdue: '#FF9479',
  today: '#F6C76E',
  upcoming: '#8FD1B4',
  tint: '#1E2F28',
  snack: '#F2EBDC',
  onSnack: '#16231E',
  snackAction: '#1E5B4A',
};
