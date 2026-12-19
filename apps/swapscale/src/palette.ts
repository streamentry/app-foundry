/**
 * Enamel gauge: a cool instrument-grey ground, white enamel plates, ink-black numbers and one signal orange
 * reserved for the target value, the swap disc and the selected unit. Every text pair is at least 4.5:1.
 */
export interface Ink {
  ground: string; plate: string; plateRaised: string; ink: string; muted: string; rule: string;
  signal: string; onSignal: string; signalWash: string; key: string; keyPressed: string; warn: string;
}

export const light: Ink = {
  ground: '#EDF0F3', plate: '#FFFFFF', plateRaised: '#F7F9FB', ink: '#121820', muted: '#4D5866', rule: '#D3D9E0',
  signal: '#B83A0B', onSignal: '#FFFFFF', signalWash: '#FBE7DD', key: '#FFFFFF', keyPressed: '#DCE2E8', warn: '#8A4B00',
};

export const dark: Ink = {
  ground: '#0D1116', plate: '#171D25', plateRaised: '#1E2630', ink: '#EEF2F6', muted: '#A9B4C1', rule: '#2C3641',
  signal: '#FF8E57', onSignal: '#1A0A02', signalWash: '#3A2219', key: '#1E2630', keyPressed: '#2C3641', warn: '#FFC27A',
};
