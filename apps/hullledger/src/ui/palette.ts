/**
 * HullLedger palette: a nautical chart. Buff land-paper, sea-blue ink, a shallow-water depth tint
 * for meter and status panels, and chart magenta for anything past due. Status is always written
 * in words as well, never shown by colour alone. Contrast is unit tested (tests/palette.test.mjs).
 */
export interface ChartPalette {
  /** Screen background: chart buff. */
  readonly canvas: string;
  /** Panels and inputs. */
  readonly paper: string;
  /** Shallow-water tint behind the meter and banners. */
  readonly depth: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines and input borders (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly overdue: string;
  readonly soon: string;
  readonly ahead: string;
  /** Text on a filled status tag. */
  readonly onStatus: string;
}

export const LIGHT: ChartPalette = {
  canvas: '#EFE6CF',
  paper: '#FAF5E8',
  depth: '#D8E7EC',
  ink: '#10263B',
  muted: '#4A5865',
  rule: '#BCAE8E',
  accent: '#1C5A85',
  onAccent: '#FFFFFF',
  overdue: '#9C1C5A',
  soon: '#7E4500',
  ahead: '#1E5E4D',
  onStatus: '#FFFFFF',
};

export const DARK: ChartPalette = {
  canvas: '#0A1621',
  paper: '#11212F',
  depth: '#15303F',
  ink: '#E9EEF1',
  muted: '#A8B6C1',
  rule: '#2E4456',
  accent: '#83C5EC',
  onAccent: '#07131D',
  overdue: '#FF93C4',
  soon: '#F2BE70',
  ahead: '#80D4B9',
  onStatus: '#07131D',
};
