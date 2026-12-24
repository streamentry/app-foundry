import type { Shade } from '../domain/types.ts';

/** The colors of DESIGN.md; `tests/look.test.mjs` compares the two and computes every contrast. */
export type Palette = {
  /** Ground behind the bands. */
  readonly felt: string;
  readonly band: string;
  readonly ink: string;
  readonly soft: string;
  readonly rule: string;
  readonly madder: string;
  readonly onfill: string;
  readonly yes: string;
  readonly short: string;
};

export const light: Palette = {
  felt: '#EFEAF0',
  band: '#FDFBFD',
  ink: '#2A1E2E',
  soft: '#64586A',
  rule: '#D3C7D7',
  madder: '#A3274F',
  onfill: '#FFFFFF',
  yes: '#23624D',
  short: '#87480A',
};

export const dark: Palette = {
  felt: '#17121A',
  band: '#231C27',
  ink: '#F2EAF3',
  soft: '#B9ABBD',
  rule: '#40354A',
  madder: '#F58BAA',
  onfill: '#2B0A16',
  yes: '#86D0B0',
  short: '#EDB264',
};

/** Pictures of yarn, the same in both themes. The outline around them is ink, so none has to stand out by itself. */
export const WOOL: Readonly<Record<Shade, string>> = {
  cream: '#F1E7D2',
  oat: '#CDB893',
  sun: '#E0AC3A',
  rust: '#B4562D',
  rose: '#D98C9C',
  plum: '#75406F',
  sky: '#8DB4CB',
  denim: '#3E5F86',
  moss: '#7E8A45',
  pine: '#2F5B49',
  smoke: '#8D8A91',
  coal: '#47424B',
};
/** Undyed, or no shade chosen. */
export const UNDYED = '#DDD3DC';
