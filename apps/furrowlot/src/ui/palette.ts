/**
 * A field in daylight and at dusk: straw paper, dark soil ink. Leaf green is only weight that is picked and accounted
 * for, and the one main action. Tag amber is only weight still waiting for a destination. Cull red is only what was
 * thrown away or would be deleted. Each is always shown with a symbol and a word.
 * Text pairs are held to 4.5:1 and shapes to 3:1 by tests/palette.test.mjs.
 */
export interface Paint {
  /** Behind everything. */
  paper: string;
  /** Sheets and rows lying on the paper. */
  sheet: string;
  press: string;
  ink: string;
  onInk: string;
  faded: string;
  rule: string;
  /** Bed outlines and furrows. */
  soil: string;
  /** The unfilled part of a bed. */
  soilWash: string;
  leaf: string;
  onLeaf: string;
  leafWash: string;
  tag: string;
  tagWash: string;
  cull: string;
  cullWash: string;
}
export const light: Paint = {
  paper: '#F3EEE3',
  sheet: '#FFFDF8',
  press: '#E6DECE',
  ink: '#22180F',
  onInk: '#FFFDF8',
  faded: '#5E5244',
  rule: '#CFC4B0',
  soil: '#7A5C3E',
  soilWash: '#E9DCC8',
  leaf: '#24602A',
  onLeaf: '#FFFFFF',
  leafWash: '#DCEBD3',
  tag: '#864600',
  tagWash: '#F8E6C8',
  cull: '#9A2B2B',
  cullWash: '#F6DEDA',
};
export const dark: Paint = {
  paper: '#17120C',
  sheet: '#221B13',
  press: '#33291D',
  ink: '#F2EADC',
  onInk: '#17120C',
  faded: '#B9AD9A',
  rule: '#5A4C3A',
  soil: '#B39570',
  soilWash: '#3A2E20',
  leaf: '#8FD08A',
  onLeaf: '#10210F',
  leafWash: '#1D3320',
  tag: '#F2B866',
  tagWash: '#3B2B12',
  cull: '#FF9E94',
  cullWash: '#40201C',
};
