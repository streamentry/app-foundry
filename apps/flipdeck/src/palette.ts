/** Index card: cool blue-white paper, navy ink, indigo accent; red/green/blue only for the three grades. */
export interface Tone {
  bg: string; card: string; ink: string; muted: string; line: string;
  accent: string; onAccent: string; okTint: string;
  again: string; againTint: string; good: string; goodTint: string; easy: string; easyTint: string;
}

export const light: Tone = {
  bg: '#EEF1F8', card: '#FFFFFF', ink: '#14213D', muted: '#4A5568', line: '#D3D9E8',
  accent: '#3B4BC0', onAccent: '#FFFFFF', okTint: '#E0E4F7',
  again: '#A8261E', againTint: '#FAE0DD', good: '#1B6B3F', goodTint: '#D8EEDF', easy: '#0B5F80', easyTint: '#D3E8F2',
};

export const dark: Tone = {
  bg: '#0F1424', card: '#19203A', ink: '#E8ECFA', muted: '#AEB7D1', line: '#2B3558',
  accent: '#A5B1FF', onAccent: '#10163A', okTint: '#262F5C',
  again: '#FFB3AB', againTint: '#4A1E1B', good: '#8EDBA8', goodTint: '#1D3A29', easy: '#8FD0EA', easyTint: '#1B3A4A',
};
