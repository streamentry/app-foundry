/**
 * LabTrend palette: graph-paper blue-grey with petrol ink. No red anywhere: a value outside the range the
 * user entered is information, not an alarm. Status colours always come with a word and a symbol.
 * Every text/background pair is contrast tested in tests/palette.test.mjs.
 */
export interface LabPalette {
  readonly canvas: string;
  readonly panel: string;
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly within: string;
  readonly outside: string;
  readonly noRange: string;
  /** Graph-paper lines (decorative, not text). */
  readonly grid: string;
}

export const LIGHT: LabPalette = {
  canvas: '#EEF3F5', panel: '#FFFFFF', well: '#DEE7EB', ink: '#121A1E', muted: '#45545B', rule: '#CBD7DC',
  accent: '#155E75', onAccent: '#FFFFFF', within: '#1E6B3A', outside: '#8A5A00', noRange: '#5E6670', grid: '#DCE6EA',
};

export const DARK: LabPalette = {
  canvas: '#0E1416', panel: '#161E21', well: '#1F2A2E', ink: '#EAF2F4', muted: '#A3B4BA', rule: '#2C393E',
  accent: '#7FD0E6', onAccent: '#06222B', within: '#7FD19A', outside: '#F0C070', noRange: '#A8B0B8', grid: '#1C272B',
};
