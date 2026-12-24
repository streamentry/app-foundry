/** The colours of DESIGN.md. `tests/palette.test.mjs` computes every pair and compares this table with the document. */
export type Palette = {
  /** Background. */
  readonly paper: string;
  /** Rows and forms. */
  readonly stub: string;
  readonly ink: string;
  /** Column heads, secondary text and the edges of controls. */
  readonly faint: string;
  /** Perforations and form lines; also the pressed state of a row. */
  readonly rule: string;
  readonly out: string;
  readonly back: string;
  readonly wait: string;
  /** Fill of the one main button; its text is `paper`. */
  readonly action: string;
};

export const light: Palette = {
  paper: '#F4F1EA',
  stub: '#FBF9F4',
  ink: '#1C1B19',
  faint: '#5F5A50',
  rule: '#CFC8B8',
  out: '#A63D17',
  back: '#1B6349',
  wait: '#8A5A00',
  action: '#1C1B19',
};

export const dark: Palette = {
  paper: '#151412',
  stub: '#1E1C19',
  ink: '#F0ECE3',
  faint: '#B3AC9E',
  rule: '#3A362F',
  out: '#F0936A',
  back: '#74CDA6',
  wait: '#E8B44C',
  action: '#F0ECE3',
};
