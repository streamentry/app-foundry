/** Ledger paper: warm cream, deep green ink. The accent marks the primary action and money kept; red only for over-budget. */
export interface Tone {
  bg: string; card: string; ink: string; muted: string; line: string;
  accent: string; onAccent: string; okTint: string; track: string;
  warn: string; warnTint: string;
}

export const light: Tone = {
  bg: '#F3F1E8', card: '#FCFBF6', ink: '#1B2A21', muted: '#4F5D54', line: '#D9D6C6',
  accent: '#1E6B49', onAccent: '#FFFFFF', okTint: '#E2EBDD', track: '#DAD7C6',
  warn: '#A8301E', warnTint: '#F6DDD6',
};

export const dark: Tone = {
  bg: '#0E1511', card: '#16201A', ink: '#E5EEE7', muted: '#A9B8AE', line: '#263329',
  accent: '#7FD1A2', onAccent: '#0B2616', okTint: '#1F3327', track: '#2B3A30',
  warn: '#FFB4A6', warnTint: '#4A201A',
};
