/** Warm dusk: sand paper and clay by day, an ember glow on near-black by night. */
export interface Tone {
  bg: string; card: string; ink: string; muted: string; line: string;
  accent: string; onAccent: string; okTint: string; ring: string; ringTrack: string; warn: string;
}

export const light: Tone = {
  bg: '#F4EEE5', card: '#FFFBF5', ink: '#2A2018', muted: '#5C5046', line: '#E0D6C7',
  accent: '#8F4326', onAccent: '#FFFFFF', okTint: '#F0DCCD', ring: '#8F4326', ringTrack: '#E7D9C8', warn: '#9A2A1E',
};

export const dark: Tone = {
  bg: '#14100D', card: '#1E1813', ink: '#F3E8DC', muted: '#BFB0A0', line: '#33291F',
  accent: '#F2B48F', onAccent: '#2A1508', okTint: '#33241A', ring: '#F2B48F', ringTrack: '#33291F', warn: '#FFB4A8',
};
