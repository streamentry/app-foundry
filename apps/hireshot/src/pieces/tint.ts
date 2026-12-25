/** The colors of DESIGN.md. `tests/look.test.mjs` compares the two and measures the contrast. */
export const DAY = {
  ground: '#F4F4F2',
  sheet: '#FFFFFF',
  ink: '#16181A',
  dim: '#51565A',
  rule: '#C9CCCD',
  edge: '#767C80',
  out: '#0B5C7A',
  back: '#B4380F',
  fill: '#16181A',
  onfill: '#FFFFFF',
  alert: '#A01C1C',
  good: '#1F6B3F',
} as const;
export type Tint = { readonly [Name in keyof typeof DAY]: string };
export const NIGHT: Tint = {
  ground: '#0D0E0F',
  sheet: '#1A1C1E',
  ink: '#F1F2F2',
  dim: '#ACB2B5',
  rule: '#35393B',
  edge: '#7C8387',
  out: '#6FC3E3',
  back: '#FF9A73',
  fill: '#F1F2F2',
  onfill: '#16181A',
  alert: '#FF9D97',
  good: '#86D3A0',
};
/** A viewfinder is black at noon and at night. */
export const FINDER = {
  ground: '#000000',
  /** The room of the picture inside it. */
  frame: '#111111',
  /** The main button on black: day and night alike, unlike on the other pages. */
  fill: '#FFFFFF',
  onfill: '#16181A',
  text: '#FFFFFF',
  dim: '#C4C9CB',
  ghost: '#FF9A73',
} as const;
