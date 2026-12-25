/** The colours of DESIGN.md. `tests/look.test.mjs` compares the two and computes the contrast of every pair. */
export type Palette = {
  readonly page: string;
  readonly sheet: string;
  readonly ink: string;
  readonly pencil: string;
  readonly line: string;
  readonly cue: string;
  readonly oncue: string;
  readonly late: string;
  readonly wait: string;
};

export const light: Palette = {
  page: '#F2F4F1',
  sheet: '#FFFFFF',
  ink: '#12201F',
  pencil: '#50605E',
  line: '#C6D0CC',
  cue: '#0A5F59',
  oncue: '#FFFFFF',
  late: '#A8321C',
  wait: '#7A5200',
};
export const dark: Palette = {
  page: '#0E1417',
  sheet: '#182126',
  ink: '#E9F0EE',
  pencil: '#A3B3B0',
  line: '#324046',
  cue: '#5FD3C4',
  oncue: '#06201D',
  late: '#FF9C82',
  wait: '#EDBE5A',
};

/** The edge of a block, by setup. It groups for the eye; the name of the setup is always written beside it. */
export const GEL_TINTS: Readonly<Record<'light' | 'dark', readonly string[]>> = {
  light: ['#2F6FB0', '#B0553A', '#7A4FA3', '#2E8056', '#A06A00', '#B23A6E', '#4B6472', '#5E7A1F'],
  dark: ['#6FB1EE', '#EE9374', '#BE97E6', '#6CC896', '#E0AC48', '#F088B2', '#9DB6C4', '#A9C866'],
};
