/**
 * FlareCheck palette: warm paper and charcoal. Signal red is reserved for deficiencies and critical items.
 * A result is always also written as a word and a glyph, never colour alone. Contrast is unit tested.
 */
export interface FlarePalette {
  readonly canvas: string;
  /** Raised sheets and item rows. */
  readonly panel: string;
  /** Recessed wells and unselected result cells. */
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines (decorative, not text). */
  readonly rule: string;
  /** Actions and links. */
  readonly accent: string;
  readonly pass: string;
  /** The only red in the app. */
  readonly deficient: string;
  readonly na: string;
  /** Text on filled accent, pass, deficient and N/A surfaces. */
  readonly onAccent: string;
}

export const LIGHT: FlarePalette = {
  canvas: '#F4F1EC',
  panel: '#FFFFFF',
  well: '#E8E3DA',
  ink: '#1B1A19',
  muted: '#57524B',
  rule: '#CFC8BC',
  accent: '#1F4E79',
  pass: '#1E6B3A',
  deficient: '#B3261E',
  na: '#57524B',
  onAccent: '#FFFFFF',
};

export const DARK: FlarePalette = {
  canvas: '#161514',
  panel: '#211F1D',
  well: '#2C2926',
  ink: '#F3EFE8',
  muted: '#BDB5AA',
  rule: '#45403A',
  accent: '#8DB8E8',
  pass: '#7FD19A',
  deficient: '#FF9D92',
  na: '#BDB5AA',
  onAccent: '#0B1A2A',
};
