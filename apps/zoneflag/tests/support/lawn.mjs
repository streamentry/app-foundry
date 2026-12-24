/** A small yard that the tests share: three stations, two views, four heads, one valve box. */
import {
  addHead,
  addStation,
  addView,
  editStation,
  EMPTY_YARD,
  savePart,
} from '../../src/yard/change.ts';
import { readFeet } from '../../src/yard/tape.ts';

export const TODAY = '2027-04-10';
export const feet = (f, i = '') => readFeet(f, i).length;
export const at = (view, u, v) => ({ view, u, v });

export const head = (id, station, place, over = {}) => ({
  id,
  station,
  head: null,
  at: place,
  note: '',
  trouble: null,
  addedOn: TODAY,
  ...over,
});
export const part = (id, over = {}) => ({
  id,
  part: 'valvebox',
  name: '',
  serves: [],
  at: null,
  first: null,
  second: null,
  between: null,
  depth: null,
  note: '',
  photo: null,
  trouble: null,
  addedOn: TODAY,
  ...over,
});
export const picture = (file = 'a1b2c3d4-front.jpg', w = 2048, h = 1536) => ({ file, w, h });

export function lawn() {
  let y = EMPTY_YARD;
  y = addView(y, { id: 'front', name: 'Front yard', picture: picture(), addedOn: '2027-04-01' });
  y = addView(y, { id: 'back', name: 'Back yard', picture: null, addedOn: '2027-04-01' });
  y = addStation(y, { id: 's1', no: 1, addedOn: '2027-04-01' });
  y = addStation(y, { id: 's2', no: 2, addedOn: '2027-04-01' });
  y = addStation(y, { id: 's3', no: 3, addedOn: '2027-04-01' });
  y = editStation(y, 's1', { name: 'Front lawn', waters: 'Lawn by the street', runtime: '12 min' });
  y = editStation(y, 's3', { name: 'Hedge', waters: 'Hedge and roses', runtime: '30 min drip' });
  y = addHead(y, head('h1', 's1', at('front', 2000, 7000), { head: 'spray' }));
  y = addHead(y, head('h2', 's1', at('front', 5000, 7000), { head: 'spray' }));
  y = addHead(y, head('h3', 's1', at('back', 5000, 5000)));
  y = addHead(y, head('h4', 's3', at('front', 9000, 4000), { head: 'rotor' }));
  y = savePart(
    y,
    part('p1', {
      name: 'Box by the maple',
      serves: ['s1', 's2'],
      at: at('front', 3000, 8000),
      first: { from: 'garage corner', length: feet('14', '3') },
      second: { from: 'driveway edge', length: feet('6') },
      depth: feet('', '4'),
    }),
  );
  return y;
}
