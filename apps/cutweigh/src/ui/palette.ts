/** The colors of DESIGN.md. `tests/look.test.mjs` compares the two and computes the contrasts. */
export type Palette = Readonly<
  Record<
    | 'paper'
    | 'sheet'
    | 'ink'
    | 'soft'
    | 'rule'
    | 'oxblood'
    | 'onox'
    | 'counter'
    | 'key'
    | 'chalk'
    | 'haze'
    | 'cut'
    | 'byproduct'
    | 'waste',
    string
  >
>;

/** By day: butcher paper. */
export const paper: Palette = {
  paper: '#F3E9D8',
  sheet: '#FBF6EA',
  ink: '#241C15',
  soft: '#665746',
  rule: '#CDBB9C',
  oxblood: '#8A1C22',
  onox: '#FFF8EC',
  counter: '#2C2A27',
  key: '#45423D',
  chalk: '#F6F0E4',
  haze: '#CBC2B4',
  cut: '#3A2C22',
  byproduct: '#8B6426',
  waste: '#6F6A63',
};

/** By night: the slate board above the counter. */
export const board: Palette = {
  paper: '#1D2427',
  sheet: '#2A3438',
  ink: '#F3F1E9',
  soft: '#B4BDBC',
  rule: '#4A5659',
  oxblood: '#F0968C',
  onox: '#2C0A0A',
  counter: '#101517',
  key: '#2F3A3F',
  chalk: '#F3F1E9',
  haze: '#AEB8B8',
  cut: '#E9E5D8',
  byproduct: '#D9B168',
  waste: '#98A3A4',
};
