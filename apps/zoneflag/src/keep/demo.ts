import { addDays } from '../yard/day.ts';
import {
  addHead,
  addStation,
  addView,
  editStation,
  EMPTY_YARD,
  logRepair,
  mark,
  savePart,
  walked,
} from '../yard/change.ts';
import { setSeasonDate, tick } from '../yard/season.ts';
import { FOOT, INCH } from '../yard/tape.ts';
import type { Day, HeadKind, Yard } from '../yard/types.ts';

/** The picture that comes with the app for store screenshots. `scripts/draw-flag.mjs` draws it. */
export const DEMO_PICTURE = 'demo-front-yard.jpg';

type Demo = {
  readonly name: string;
  readonly waters: string;
  readonly runtime: string;
  readonly kind: HeadKind;
  readonly heads: readonly (readonly [view: 'front' | 'back', u: number, v: number])[];
};
const STATIONS: readonly Demo[] = [
  {
    name: 'Street side',
    waters: 'Lawn along the sidewalk',
    runtime: '12 min, early',
    kind: 'spray',
    heads: [
      ['front', 1300, 8700],
      ['front', 3300, 8900],
      ['front', 5300, 8800],
    ],
  },
  {
    name: 'House side',
    waters: 'Lawn below the windows',
    runtime: '10 min',
    kind: 'spray',
    heads: [
      ['front', 1500, 6900],
      ['front', 3600, 6800],
      ['front', 4300, 7300],
    ],
  },
  {
    name: 'Hedge',
    waters: 'Hedge and roses',
    runtime: '30 min, twice a week',
    kind: 'drip',
    heads: [
      ['front', 700, 6000],
      ['front', 2500, 5900],
    ],
  },
  {
    name: 'Back lawn',
    waters: 'Big lawn behind the house',
    runtime: '25 min',
    kind: 'rotor',
    heads: [
      ['back', 1500, 2500],
      ['back', 8200, 2600],
      ['back', 1600, 7600],
      ['back', 8300, 7400],
    ],
  },
  {
    name: 'Maple',
    waters: 'Tree ring',
    runtime: '8 min',
    kind: 'bubbler',
    heads: [['back', 5000, 5000]],
  },
];

/** A made-up yard with something to show on every page. */
export function demoYard(today: Day): Yard {
  const day = (n: number): Day => addDays(today, -n);
  let y = addView(EMPTY_YARD, {
    id: 'front',
    name: 'Front yard',
    picture: { file: DEMO_PICTURE, w: 1200, h: 1600 },
    addedOn: day(400),
  });
  y = addView(y, { id: 'back', name: 'Back yard', picture: null, addedOn: day(400) });
  STATIONS.forEach((s, i) => {
    const id = `s${i + 1}`;
    y = addStation(y, { id, no: i + 1, addedOn: day(400) });
    y = editStation(y, id, { name: s.name, waters: s.waters, runtime: s.runtime });
    s.heads.forEach(([view, u, v], n) => {
      y = addHead(y, {
        id: `${id}h${n + 1}`,
        station: id,
        head: s.kind,
        at: { view, u, v },
        note: '',
        trouble: null,
        addedOn: day(400),
      });
    });
    y = walked(y, id, day(20 + i));
  });
  y = addStation(y, { id: 's6', no: 6, addedOn: day(3) });
  y = savePart(y, {
    id: 'box',
    part: 'valvebox',
    name: 'Box by the maple',
    serves: ['s1', 's2', 's3'],
    at: { view: 'front', u: 6400, v: 7600 },
    first: { from: 'garage corner', length: 14 * FOOT + 3 * INCH },
    second: { from: 'driveway edge', length: 6 * FOOT },
    between: 15 * FOOT,
    depth: 4 * INCH,
    note: 'Street side of the line, under the bark.',
    photo: null,
    trouble: null,
    addedOn: day(390),
  });
  y = savePart(y, {
    id: 'shutoff',
    part: 'shutoff',
    name: '',
    serves: [],
    at: { view: 'front', u: 3900, v: 5750 },
    first: null,
    second: null,
    between: null,
    depth: null,
    note: '',
    photo: null,
    trouble: null,
    addedOn: day(390),
  });
  y = logRepair(
    y,
    {
      id: 'r1',
      on: day(130),
      about: { kind: 'head', id: 's1h2' },
      did: 'Riser replaced after the mower',
      part: '4 in pop-up',
      cost: 650,
    },
    false,
  );
  y = mark(y, 's2h3', { what: 'tilted', since: day(6), note: '' });
  y = setSeasonDate(y, 'startup', addDays(today, 9));
  return tick(y, 'startup', 'water-on');
}
