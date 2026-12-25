/** The color table of DESIGN.md. `tests/look.test.mjs` measures every pair and compares both tables. */
export type Paint = Readonly<
  Record<
    | 'floor'
    | 'tag'
    | 'ink'
    | 'dim'
    | 'line'
    | 'slab'
    | 'onslab'
    | 'slabdim'
    | 'hazard'
    | 'onfill'
    | 'late'
    | 'soon'
    | 'good',
    string
  >
>;
export const DAY_PAINT: Paint = {
  floor: '#DDE2E5',
  tag: '#FBFCFC',
  ink: '#14191C',
  dim: '#48535A',
  line: '#B9C2C7',
  slab: '#14191C',
  onslab: '#F4F7F8',
  slabdim: '#B4BFC5',
  hazard: '#FFC629',
  onfill: '#14191C',
  late: '#A3211A',
  soon: '#734600',
  good: '#17593B',
};
export const NIGHT_PAINT: Paint = {
  floor: '#0E1113',
  tag: '#1C2226',
  ink: '#EEF2F4',
  dim: '#A9B4BA',
  line: '#3A444A',
  slab: '#262E33',
  onslab: '#F4F7F8',
  slabdim: '#B4BFC5',
  hazard: '#FFC629',
  onfill: '#14191C',
  late: '#FF9C8F',
  soon: '#FFCB4D',
  good: '#82D4A7',
};
