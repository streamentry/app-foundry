import { addDays } from './domain/dates.ts';
import {
  EMPTY_TRUCK,
  addItem,
  closeDay,
  savePitch,
  setAllDone,
  setDone,
  startPlan,
  type Result,
} from './domain/truck.ts';
import type { Item, Pitch, Truck } from './domain/types.ts';

const item = (
  id: string,
  name: string,
  unit: Item['unit'],
  batch: number,
  guess: number,
  keeps: number,
): Item => ({ id, name, unit, batch, guess, keeps, createdAt: 1 });
const ITEMS = [
  item('pork', 'Pulled pork', 'kg', 2000, 7000, 1),
  item('slaw', 'Red slaw', 'kg', 1000, 3000, 1),
  item('buns', 'Brioche buns', 'each', 12_000, 80_000, 1),
  item('beans', 'Smoked beans', 'L', 1500, 4000, 2),
  item('pickles', 'Quick pickles', 'kg', 500, 1000, 7),
  item('cookies', 'Oat cookies', 'each', 10_000, 20_000, 3),
];
const MARKET: Pitch = { id: 'market', name: 'Canal Market', start: 660, end: 900, createdAt: 1 };
const YARD: Pitch = { id: 'yard', name: 'Brewery Yard', start: 1020, end: 1320, createdAt: 1 };
type Ends = Readonly<Record<string, readonly [left: number, soldAt?: number, kept?: boolean]>>;
const PAST: readonly (readonly [
  daysAgo: number,
  pitch: Pitch,
  expected: number,
  actual: number,
  ends: Ends,
])[] = [
  [
    15,
    MARKET,
    150,
    162,
    {
      pork: [0, 810],
      slaw: [1000],
      buns: [0, 825],
      beans: [1500, undefined, true],
      pickles: [500, undefined, true],
      cookies: [10_000, undefined, true],
    },
  ],
  [
    12,
    YARD,
    120,
    105,
    {
      pork: [2000, undefined, true],
      slaw: [1000],
      buns: [12_000],
      beans: [1500],
      pickles: [500, undefined, true],
      cookies: [0],
    },
  ],
  [
    8,
    MARKET,
    160,
    171,
    {
      pork: [0, 840],
      slaw: [0],
      buns: [0],
      beans: [1500],
      pickles: [500, undefined, true],
      cookies: [0, 855],
    },
  ],
  [
    1,
    MARKET,
    170,
    176,
    {
      pork: [0],
      slaw: [1000],
      buns: [12_000],
      beans: [1500, undefined, true],
      pickles: [500, undefined, true],
      cookies: [10_000, undefined, true],
    },
  ],
];

/**
 * The sample truck of screenshot builds: four finished days (demo-15, demo-12, demo-8, demo-1, by days ago) and
 * today's open list, demo-now. store/shots.json opens screens by these ids (tests/screenshots.test.mjs).
 */
export function sampleTruck(today: string): Truck {
  let t = ITEMS.reduce(
    (x, i) => addItem(x, i, 10),
    savePitch(savePitch(EMPTY_TRUCK, MARKET, 10), YARD, 10),
  );
  for (const [ago, pitch, expected, actual, ends] of PAST) {
    const id = `demo-${ago}`;
    t = setAllDone(
      startPlan(
        t,
        {
          id,
          date: addDays(today, -ago),
          pitchId: pitch.id,
          expected,
          start: pitch.start,
          end: pitch.end,
        },
        10,
      ),
      id,
    );
    const outs = Object.fromEntries(
      t.days.at(-1)!.lines.map((l): [string, Result] => {
        const [left, soldAt, kept] = ends[l.itemId] ?? [0];
        return [
          l.itemId,
          {
            left: Math.min(left, l.have + l.make),
            soldAt: soldAt ?? null,
            kept: kept ?? false,
            old: false,
          },
        ];
      }),
    );
    t = closeDay(
      t,
      id,
      { actual, end: pitch.end, outs, made: [] },
      Date.now() - ago * 86_400_000,
      10,
    );
  }
  t = startPlan(
    t,
    {
      id: 'demo-now',
      date: today,
      pitchId: MARKET.id,
      expected: 180,
      start: MARKET.start,
      end: MARKET.end,
    },
    10,
  );
  return setDone(setDone(t, 'demo-now', 'slaw', true), 'demo-now', 'buns', true);
}
