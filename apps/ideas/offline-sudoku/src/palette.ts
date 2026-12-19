/** Pencil on newsprint: warm paper, graphite givens, blue-pencil entries, a red-pencil mistake mark. */
export interface Ink {
  paper: string;
  sheet: string;
  graphite: string;
  pencil: string;
  faint: string;
  rule: string;
  heavyRule: string;
  select: string;
  peer: string;
  same: string;
  wrong: string;
  onAccent: string;
  accent: string;
}

export const light: Ink = {
  paper: '#F4F0E6',
  sheet: '#FFFDF7',
  graphite: '#22201C',
  pencil: '#1F4E8C',
  faint: '#5C5850',
  rule: '#CFC8B8',
  heavyRule: '#3A3630',
  select: '#D9E6F7',
  peer: '#EEE9DC',
  same: '#C7D9F2',
  wrong: '#B3261E',
  onAccent: '#FFFFFF',
  accent: '#1F4E8C',
};

export const dark: Ink = {
  paper: '#151412',
  sheet: '#1E1D1A',
  graphite: '#F1EDE4',
  pencil: '#9CC2FF',
  faint: '#B9B3A6',
  rule: '#3B3833',
  heavyRule: '#BDB6A8',
  select: '#28405F',
  peer: '#2A2824',
  same: '#2F4B73',
  wrong: '#FFB4AB',
  onAccent: '#0E2240',
  accent: '#9CC2FF',
};
