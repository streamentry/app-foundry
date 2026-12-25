import type { Swatch } from '../core/plan.ts';

/**
 * Chalk-blue ground and indigo ink around a green cutting mat. Magenta, the color of a fabric marker, belongs to the
 * next cut and the main action; green only to what is cut. tests/palette.test.mjs checks the pairs that are used.
 */
export interface Palette {
  readonly ground: string;
  readonly panel: string;
  readonly press: string;
  readonly ink: string;
  readonly soft: string;
  readonly rule: string;
  readonly edge: string;
  readonly marker: string;
  readonly onMarker: string;
  readonly done: string;
  readonly alert: string;
  readonly mat: string;
  readonly matLine: string;
  readonly onMat: string;
}
export const light: Palette = {
  ground: '#EDF1F7',
  panel: '#FFFFFF',
  press: '#DCE3EE',
  ink: '#1B2344',
  soft: '#515C7A',
  rule: '#D3DAE6',
  edge: '#7580A0',
  marker: '#B3195E',
  onMarker: '#FFFFFF',
  done: '#1E6B45',
  alert: '#9C3B00',
  mat: '#17493F',
  matLine: '#2C6A5D',
  onMat: '#E8F5EF',
};
export const dark: Palette = {
  ground: '#11142A',
  panel: '#1C2140',
  press: '#2A3054',
  ink: '#EDF0FA',
  soft: '#A9B3D1',
  rule: '#313862',
  edge: '#7480A8',
  marker: '#FF8FBB',
  onMarker: '#2B0717',
  done: '#7FD3A4',
  alert: '#FFB27A',
  mat: '#123A33',
  matLine: '#23564B',
  onMat: '#DDF2EA',
};

const WHITE = '#FFFFFF';
const NIGHT = '#1B2344';
/** Cloth keeps its color in both themes. Each has a letter color, because fabrics are told apart by letter too. */
export const fabricColors: Readonly<
  Record<Swatch, { readonly cloth: string; readonly letter: string }>
> = {
  indigo: { cloth: '#34418C', letter: WHITE },
  cream: { cloth: '#F3E7CF', letter: NIGHT },
  rose: { cloth: '#E9A0B3', letter: NIGHT },
  moss: { cloth: '#55733A', letter: WHITE },
  gold: { cloth: '#E2B23C', letter: NIGHT },
  sky: { cloth: '#8CC0E6', letter: NIGHT },
  brick: { cloth: '#A5402C', letter: WHITE },
  plum: { cloth: '#6A3A72', letter: WHITE },
  slate: { cloth: '#566373', letter: WHITE },
  mint: { cloth: '#A9DCC4', letter: NIGHT },
};
