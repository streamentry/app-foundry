/** Jobs for the tests. */
import { plain, inch } from './bench.mjs';

export const TODAY = '2026-12-25';
export const fabric = (over = {}) => ({ name: 'Tweed', price: null, ...plain(), ...over });
let n = 0;
export const piece = (w, l, over = {}) => ({
  id: `p${(n += 1)}`,
  name: 'Seat',
  part: 'seat',
  w: inch(w),
  l: inch(l),
  qty: 1,
  centre: false,
  match: false,
  mayTurn: false,
  typical: false,
  ...over,
});
export const job = (over = {}) => ({
  id: 'j1',
  name: 'Armchair',
  note: '',
  ruler: 'inch',
  fabric: fabric(),
  pieces: [piece(24, 26)],
  welt: { length: 0, strip: inch(1.5), bias: false },
  seam: 0,
  waste: 0,
  spareRepeat: false,
  run: 'up',
  stage: 'draft',
  stageOn: TODAY,
  touchedOn: TODAY,
  ordered: null,
  finished: false,
  madeAt: 1,
  ...over,
});
