import { addDays, atHour, type Day } from './days.ts';
import { addStop, EMPTY_BOOK, saveCustomer, saveType } from './ledger.ts';
import { DEFAULT_SETTINGS, type Settings } from './settings.ts';
import type { Book } from './types.ts';

/** An invented dairy round for store screenshots. Every business in it is made up. */
export const SAMPLE_SETTINGS: Settings = {
  ...DEFAULT_SETTINGS,
  business: 'Alder Lane Dairy',
  currency: 'EUR',
};

const TYPES: readonly [id: string, name: string, minor: number | null, owned: number | null][] = [
  ['milk', 'Milk crate', 450, 320],
  ['tray', 'Bread tray', 600, 140],
  ['churn', 'Churn', 8500, 24],
];

const CUSTOMERS: readonly string[] = [
  'Harbour Cafe',
  'Mill Street Deli',
  'The Copper Kettle',
  'Northgate School',
  'Pine & Rye Bakery',
  'Station Kiosk',
  'Orchard Farm Shop',
  'Lantern Hotel',
];

/** customer index, days ago, then [type, out, back, lost] lines */
type SampleStop = readonly [
  number,
  number,
  readonly (readonly [string, number, number, number])[],
  string?,
];
const STOPS: readonly SampleStop[] = [
  [
    1,
    52,
    [
      ['milk', 14, 0, 0],
      ['tray', 6, 0, 0],
    ],
  ],
  [
    7,
    41,
    [
      ['milk', 20, 0, 0],
      ['churn', 2, 0, 0],
    ],
    'Goods lift, ask for Ana',
  ],
  [0, 33, [['milk', 12, 0, 0]]],
  [3, 30, [['milk', 18, 0, 0]]],
  [
    2,
    21,
    [
      ['milk', 8, 0, 0],
      ['tray', 10, 0, 0],
    ],
  ],
  [3, 16, [['milk', 10, 18, 0]]],
  [7, 13, [['milk', 6, 16, 1]], 'One crate split'],
  [
    0,
    12,
    [
      ['milk', 9, 12, 0],
      ['tray', 4, 0, 0],
    ],
  ],
  [4, 9, [['tray', 25, 0, 0]]],
  [
    2,
    7,
    [
      ['milk', 6, 8, 0],
      ['tray', 4, 7, 0],
    ],
  ],
  [6, 5, [['milk', 9, 0, 0]]],
  [4, 2, [['tray', 15, 22, 0]]],
  [0, 1, [['milk', 7, 5, 0]]],
  [5, 1, [['milk', 4, 0, 0]]],
  [5, 0, [['milk', 0, 4, 0]]],
];

export function sampleBook(today: Day): Book {
  const start = atHour(addDays(today, -60), 8);
  const typed = TYPES.reduce<Book>(
    (b, [id, name, depositMinor, owned], i) =>
      saveType(b, { id, name, depositMinor, owned, retired: false, createdAt: start + i }),
    EMPTY_BOOK,
  );
  const named = CUSTOMERS.reduce<Book>(
    (b, name, i) =>
      saveCustomer(b, { id: `c${i}`, name, note: '', retired: false, createdAt: start + i }),
    typed,
  );
  return STOPS.reduce<Book>((b, [who, ago, lines, note = ''], i) => {
    const day = addDays(today, -ago);
    return addStop(
      b,
      {
        stopId: `s${i}`,
        customerId: `c${who}`,
        day,
        at: atHour(day, 6) + i * 60_000,
        note,
        lines: lines.map(([typeId, out, back, lost], n) => ({
          id: `s${i}-${n}`,
          typeId,
          out,
          back,
          lost,
        })),
      },
      today,
    );
  }, named);
}
