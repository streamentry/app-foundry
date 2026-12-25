import { addItem, saveQuote, EMPTY_BOOK } from './domain/book.ts';
import type { Book, ItemInput } from './domain/types.ts';
import { parsePack } from './domain/pack.ts';

const DAY = 86_400_000;
type Row = readonly [
  supplier: string,
  pack: string,
  price: number,
  ageDays: number,
  yieldPct?: number,
  before?: number,
];
const ROWS: readonly (readonly [ItemInput, readonly Row[]])[] = [
  [
    {
      name: 'Chicken thighs',
      dim: 'weight',
      basis: 'lb',
      need: 12,
      serving: { size: 6, unit: 'oz' },
    },
    [
      ['Harbor Provisions', '4/10 lb', 7480, 3, 100, 6990],
      ['Mill Street Foods', '10 lb', 2190, 2],
      ['Eastside Cash & Carry', '40 lb', 7120, 6, 85],
    ],
  ],
  [
    { name: 'Yellow onions', dim: 'weight', basis: 'lb', need: 50, serving: null },
    [
      ['Mill Street Foods', '50 lb', 2350, 2],
      ['Harbor Provisions', '10/5 lb', 2895, 3],
    ],
  ],
  [
    { name: 'Heavy cream', dim: 'volume', basis: 'qt', need: 12, serving: null },
    [
      ['Harbor Provisions', '12/1 qt', 5140, 21],
      ['Eastside Cash & Carry', '9/.5 gal', 7290, 24],
    ],
  ],
  [
    { name: 'Eggs, large', dim: 'count', basis: 'dozen', need: 30, serving: null },
    [
      ['Mill Street Foods', '15 dz', 4125, 1, 100, 4480],
      ['Harbor Provisions', '30 dz', 8370, 3],
    ],
  ],
];

/**
 * The sample price book of screenshot builds. Item ids are demo-0 to demo-3 and quote ids demo-<item>-<n>:
 * store/shots.json opens screens by them (tests/screenshots.test.mjs).
 */
export function sampleBook(now: number): Book {
  let book = EMPTY_BOOK;
  ROWS.forEach(([input, rows], i) => {
    const id = `demo-${i}`;
    book = addItem(book, input, id, now);
    rows.forEach(([supplier, text, priceMinor, age, yieldPct = 100, before], n) => {
      const r = parsePack(text, input.dim);
      if (!r.ok) return;
      const quote = { supplier, priceMinor, pack: r.pack, yieldPct };
      const qid = `${id}-${n}`;
      if (before !== undefined)
        book = saveQuote(
          book,
          id,
          null,
          { ...quote, priceMinor: before },
          qid,
          now - (age + 14) * DAY,
        );
      book = saveQuote(book, id, before === undefined ? null : qid, quote, qid, now - age * DAY);
    });
  });
  return book;
}
