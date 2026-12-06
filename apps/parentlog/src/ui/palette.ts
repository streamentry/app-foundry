/**
 * ParentLog palette: warm sand and umber, calm by design. Red appears only for MISSED, always with a symbol and a word.
 * Every text/background pair is contrast tested in tests/palette.test.mjs.
 */
export interface LogPalette {
  readonly canvas: string;
  readonly panel: string;
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines and the spine (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly onTime: string;
  readonly late: string;
  readonly missed: string;
  readonly revised: string;
}

export const LIGHT: LogPalette = {
  canvas: '#F4F1EC', panel: '#FFFFFF', well: '#E8E2D9', ink: '#1D1915', muted: '#574F47', rule: '#D9D1C6',
  accent: '#6B4423', onAccent: '#FFFFFF', onTime: '#1E6B3A', late: '#8A5A00', missed: '#AE2328', revised: '#5E6670',
};

export const DARK: LogPalette = {
  canvas: '#12100D', panel: '#1B1814', well: '#26221C', ink: '#F2EEE8', muted: '#B4AA9E', rule: '#373129',
  accent: '#F0C29A', onAccent: '#2A1608', onTime: '#7FD19A', late: '#F0C070', missed: '#FF9C9C', revised: '#A8B0B8',
};
