import { addDays, atHour, dayOf } from './domain/dates.ts';
import {
  EMPTY_FARM,
  addDispatch,
  addPick,
  saveBed,
  saveContainer,
  saveCrop,
  saveOutlet,
} from './domain/farm.ts';
import type { Farm, OutletKind } from './domain/types.ts';
import { showDemo } from './store.ts';

const BEDS: readonly (readonly [string, string, number])[] = [
  ['n1', 'North 1', 3000],
  ['n2', 'North 2', 3000],
  ['n3', 'North 3', 2400],
  ['t1', 'Tunnel', 1500],
  ['s1', 'South long', 4500],
];
const CROPS: readonly (readonly [string, string, string])[] = [
  ['carrot', 'Carrots', 'CAR'],
  ['kale', 'Kale', 'KAL'],
  ['salad', 'Salad mix', 'SAL'],
  ['beet', 'Beetroot', 'BEE'],
  ['tomato', 'Tomatoes', 'TOM'],
];
const OUTLETS: readonly (readonly [string, string, OutletKind])[] = [
  ['market', 'Saturday market', 'market'],
  ['boxes', 'Veg boxes', 'box'],
  ['luna', 'Cafe Luna', 'restaurant'],
  ['pantry', 'Food pantry', 'donated'],
  ['compost', 'Compost', 'culled'],
];
/** Days ago, crop, bed, kilograms on the scale, crates. */
const PICKS: readonly (readonly [number, string, string, number, number])[] = [
  [16, 'carrot', 'n1', 24.6, 2],
  [16, 'kale', 'n2', 9.4, 1],
  [13, 'salad', 't1', 6.2, 1],
  [13, 'tomato', 't1', 14.8, 2],
  [9, 'carrot', 'n1', 27.2, 2],
  [9, 'beet', 's1', 31.5, 3],
  [9, 'kale', 'n2', 10.1, 1],
  [6, 'salad', 't1', 6.9, 1],
  [6, 'tomato', 't1', 17.3, 2],
  [2, 'carrot', 'n3', 19.8, 2],
  [2, 'kale', 'n2', 11.2, 1],
  [2, 'beet', 's1', 28.4, 3],
  [0, 'carrot', 'n1', 13.0, 1],
  [0, 'carrot', 'n3', 11.4, 1],
  [0, 'salad', 't1', 7.6, 1],
];
/** Days ago of the lot, crop, destination, share of the lot. */
const SENT: readonly (readonly [number, string, string, number])[] = [
  [16, 'carrot', 'market', 1],
  [16, 'kale', 'boxes', 1],
  [13, 'salad', 'luna', 1],
  [13, 'tomato', 'market', 0.9],
  [13, 'tomato', 'compost', 0.1],
  [9, 'carrot', 'boxes', 1],
  [9, 'beet', 'market', 0.8],
  [9, 'beet', 'pantry', 0.2],
  [9, 'kale', 'boxes', 1],
  [6, 'salad', 'luna', 1],
  [6, 'tomato', 'market', 1],
  [2, 'carrot', 'market', 1],
  [2, 'kale', 'boxes', 0.6],
  [2, 'beet', 'market', 1],
  [0, 'salad', 'luna', 1],
];
const CRATE_G = 1800;

function sampleFarm(today: string): Farm {
  let f = EMPTY_FARM;
  const listed = (id: string, name: string) => ({ id, name, retired: false, createdAt: 1 });
  for (const [id, name, lengthCm] of BEDS) f = saveBed(f, { ...listed(id, name), lengthCm });
  for (const [id, name, code] of CROPS) f = saveCrop(f, { ...listed(id, name), code });
  for (const [id, name, kind] of OUTLETS) f = saveOutlet(f, { ...listed(id, name), kind });
  f = saveContainer(f, { ...listed('crate', 'Green crate'), tareG: CRATE_G });
  PICKS.forEach(([ago, cropId, bedId, kg, count], i) => {
    const day = addDays(today, -ago);
    f = addPick(f, {
      id: `demo-p${i}`,
      cropId,
      bedId,
      day,
      at: atHour(day, 8) + i * 240_000,
      grossG: Math.round(kg * 1000),
      containerId: 'crate',
      count,
      tareG: CRATE_G,
    });
  });
  SENT.forEach(([ago, cropId, outletId, share], i) => {
    const day = addDays(today, -ago);
    const net = f.picks.reduce(
      (sum, x) => (x.cropId === cropId && x.day === day ? sum + x.grossG - x.count * x.tareG : sum),
      0,
    );
    const sent = f.dispatches.reduce(
      (sum, d) => (d.cropId === cropId && d.day === day ? sum + d.grams : sum),
      0,
    );
    const grams = Math.min(net - sent, Math.round((net * share) / 100) * 100);
    if (grams > 0)
      f = addDispatch(f, {
        id: `demo-d${i}`,
        cropId,
        day,
        outletId,
        grams,
        at: atHour(day, 13) + i * 60_000,
      });
  });
  return f;
}

/** Sample data for screenshots, only in builds made with EXPO_PUBLIC_DEMO_SEED=1. Nothing is scheduled or saved. */
export function applyDemo(): boolean {
  if (process.env.EXPO_PUBLIC_DEMO_SEED !== '1') return false;
  showDemo(sampleFarm(dayOf(Date.now())));
  return true;
}
