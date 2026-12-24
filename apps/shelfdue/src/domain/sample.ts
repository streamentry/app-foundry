import { addDays, type Day } from './dates.ts';
import { EMPTY_SHOP, addAction, addBatch, saveProduct, saveSection } from './shop.ts';
import type { ActionKind, Shop, Step } from './types.ts';

const SECTIONS = ['Dairy cooler', 'Bakery shelf', 'Deli counter', 'Aisle 2', 'Counter'] as const;
/** name, section, markdown days, price in minor units */
const PRODUCTS: readonly (readonly [string, number, number, number])[] = [
  ['Whole milk 1 L', 0, 3, 139],
  ['Greek yoghurt 500 g', 0, 6, 245],
  ['Butter 250 g', 0, 14, 289],
  ['Sourdough loaf', 1, 1, 420],
  ['Oat cookies', 1, 5, 310],
  ['Sliced ham 150 g', 2, 4, 349],
  ['Hummus 200 g', 2, 5, 275],
  ['Tomato passata', 3, 60, 189],
  ['Brown rice 1 kg', 3, 90, 329],
  ['Chocolate bar', 4, 30, 159],
];
/** product, days from today to its date, units, days ago it was logged */
const BATCHES: readonly (readonly [number, number, number, number])[] = [
  [0, -1, 6, 8],
  [0, 2, 12, 4],
  [0, 6, 12, 1],
  [1, 1, 8, 12],
  [1, 9, 10, 3],
  [2, 20, 10, 6],
  [3, 0, 5, 1],
  [4, 4, 9, 6],
  [5, 3, 7, 5],
  [6, 12, 6, 2],
  [7, 40, 24, 20],
  [8, 150, 12, 30],
  [9, 6, 30, 45],
  // Closed over the last weeks, for Losses.
  [0, -9, 12, 16],
  [0, -16, 12, 23],
  [3, -3, 6, 4],
  [3, -6, 6, 7],
  [5, -12, 8, 20],
  [1, -20, 10, 32],
];
/** batch, kind, days ago, units left, per cent, step */
const ACTIONS: readonly (readonly [number, ActionKind, number, number, number, Step | null])[] = [
  [3, 'markdown', 3, 5, 30, 'first'],
  [12, 'markdown', 2, 22, 20, 'first'],
  [13, 'markdown', 11, 5, 30, 'first'],
  [13, 'pull', 8, 3, 0, null],
  [14, 'markdown', 18, 6, 30, 'first'],
  [14, 'pull', 15, 4, 0, null],
  [15, 'pull', 2, 2, 0, null],
  [16, 'pull', 5, 3, 0, null],
  [17, 'markdown', 15, 4, 30, 'first'],
  [17, 'sold', 13, 0, 0, null],
  [18, 'sold', 22, 0, 0, null],
];

const atHour = (day: Day, hour: number): number =>
  new Date(
    Number(day.slice(0, 4)),
    Number(day.slice(5, 7)) - 1,
    Number(day.slice(8, 10)),
    hour,
  ).getTime();

/** A small shop a few weeks into using the log. Built through the same rules as typed entries. */
export function sampleShop(today: Day): Shop {
  let s = EMPTY_SHOP;
  SECTIONS.forEach((name, i) => {
    s = saveSection(s, { id: `demo-s${i}`, name, order: i + 1, retired: false, createdAt: i });
  });
  PRODUCTS.forEach(([name, section, leadDays, priceMinor], i) => {
    s = saveProduct(s, {
      id: `demo-p${i}`,
      name,
      sectionId: `demo-s${section}`,
      leadDays,
      priceMinor,
      retired: false,
      createdAt: i,
    });
  });
  BATCHES.forEach(([product, inDays, qty, ago], i) => {
    const addedDay = addDays(today, -ago);
    s = addBatch(s, {
      id: `demo-b${i}`,
      productId: `demo-p${product}`,
      date: addDays(today, inDays),
      qty,
      priceMinor: PRODUCTS[product]![3],
      addedAt: atHour(addedDay, 7) + i * 60_000,
      addedDay,
    });
  });
  // Oldest first: the log keeps entries in the order they happened.
  [...ACTIONS]
    .sort((a, b) => b[2] - a[2])
    .forEach(([batch, kind, ago, left, pct, step], i) => {
      const day = addDays(today, -ago);
      s = addAction(s, {
        id: `demo-a${i}`,
        batchId: `demo-b${batch}`,
        kind,
        day,
        at: atHour(day, 8) + i * 60_000,
        left,
        pct,
        step,
      });
    });
  return s;
}
