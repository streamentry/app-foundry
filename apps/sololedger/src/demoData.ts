/**
 * Fictional records for store screenshots. Built with the app's own validators, so every record would pass a restore,
 * and never written to SQLite. Dates are relative to `today`: last quarter is closed, this quarter is open.
 */
import {
  fromDateKey, dateKey, makeCategory, makeCounters, makeEntry, makeQuarterEvent, makeRate, makeSettings, quarterEnd,
  quarterStartFor, shiftQuarter, STARTER_CATEGORIES,
  type DateKey, type Entry, type EntryKind, type QuarterEvent, type TaxMode,
} from './domain/index.ts';
import type { Records } from './data/repository';

const FISCAL_START = 1;
const STANDARD = 2000;
const REDUCED = 500;

/** The demo entry with a tax working worth showing on the entry screen. */
export const DEMO_ENTRY_ID = 'demo-e15';

interface Line {
  readonly day: number;
  readonly kind: EntryKind;
  readonly description: string;
  readonly categoryId: string;
  readonly amountMinor: number;
  readonly taxBps: number;
  readonly taxMode?: TaxMode;
  readonly method: string;
}

const EARLIER_QUARTER: readonly Line[] = [
  { day: 10, kind: 'income', description: 'Piano lessons, spring term', categoryId: 'cat-sales', amountMinor: 41000, taxBps: STANDARD, method: 'Transfer' },
  { day: 31, kind: 'expense', description: 'Studio rent', categoryId: 'cat-rent', amountMinor: 55000, taxBps: 0, method: 'Transfer' },
  { day: 52, kind: 'income', description: 'Summer masterclass', categoryId: 'cat-sales', amountMinor: 64000, taxBps: STANDARD, method: 'Transfer' },
];

const LAST_QUARTER: readonly Line[] = [
  { day: 3, kind: 'income', description: 'Piano lessons, week 1', categoryId: 'cat-sales', amountMinor: 48000, taxBps: STANDARD, method: 'Transfer' },
  { day: 9, kind: 'expense', description: 'Sheet music', categoryId: 'cat-supplies', amountMinor: 3650, taxBps: REDUCED, method: 'Card' },
  { day: 17, kind: 'income', description: 'Group workshop', categoryId: 'cat-sales', amountMinor: 72000, taxBps: STANDARD, method: 'Transfer' },
  { day: 30, kind: 'expense', description: 'Studio rent', categoryId: 'cat-rent', amountMinor: 55000, taxBps: 0, method: 'Transfer' },
  { day: 44, kind: 'expense', description: 'Train to recital', categoryId: 'cat-travel', amountMinor: 2840, taxBps: 0, method: 'Card' },
  { day: 61, kind: 'income', description: 'Exam preparation', categoryId: 'cat-sales', amountMinor: 39000, taxBps: STANDARD, method: 'Cash' },
];

const THIS_QUARTER: readonly Line[] = [
  { day: 2, kind: 'income', description: 'Piano lessons, October', categoryId: 'cat-sales', amountMinor: 52000, taxBps: STANDARD, method: 'Transfer' },
  { day: 5, kind: 'expense', description: 'Studio rent', categoryId: 'cat-rent', amountMinor: 55000, taxBps: 0, method: 'Transfer' },
  { day: 12, kind: 'expense', description: 'Phone plan', categoryId: 'cat-phone', amountMinor: 2400, taxBps: STANDARD, method: 'Card' },
  { day: 20, kind: 'expense', description: 'Metronome and stand', categoryId: 'cat-equipment', amountMinor: 8900, taxBps: STANDARD, method: 'Card' },
  { day: 34, kind: 'income', description: 'Piano lessons, November', categoryId: 'cat-sales', amountMinor: 56000, taxBps: STANDARD, method: 'Transfer' },
  { day: 41, kind: 'expense', description: 'Booking platform fee', categoryId: 'cat-fees', amountMinor: 1500, taxBps: STANDARD, taxMode: 'excludes', method: 'Card' },
  { day: 55, kind: 'income', description: 'Winter recital tickets', categoryId: 'cat-sales', amountMinor: 31500, taxBps: STANDARD, method: 'Cash' },
  { day: 63, kind: 'expense', description: 'Printing programmes', categoryId: 'cat-supplies', amountMinor: 4200, taxBps: REDUCED, method: 'Card' },
  { day: 70, kind: 'income', description: 'Piano lessons, December', categoryId: 'cat-sales', amountMinor: 49000, taxBps: STANDARD, method: 'Transfer' },
];

function addDaysKey(key: DateKey, days: number): DateKey {
  const d = fromDateKey(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

/** A date `day` days into the quarter, never past `limit`. */
function dayIn(start: DateKey, day: number, limit: DateKey): DateKey {
  const date = addDaysKey(start, day);
  return date > limit ? limit : date;
}

function entryOf(line: Line, number: number, date: DateKey): Entry {
  return makeEntry({
    id: `demo-e${number}`, number, date, kind: line.kind, description: line.description, categoryId: line.categoryId,
    amountMinor: line.amountMinor, taxBps: line.taxBps, taxMode: line.taxMode ?? 'includes', method: line.method, note: '',
    status: 'active', voided: null, adjustsId: null,
  });
}

/** Three quarters of a fictional piano teacher's tape: the earlier two closed, this one open with a void and an adjustment. */
export function demoRecords(today: DateKey): Records {
  const currentStart = quarterStartFor(today, FISCAL_START);
  const lastStart = shiftQuarter(currentStart, -1);
  const lastEnd = quarterEnd(lastStart);
  const earlierStart = shiftQuarter(currentStart, -2);
  const lines = [
    ...EARLIER_QUARTER.map((l) => ({ line: l, date: dayIn(earlierStart, l.day, quarterEnd(earlierStart)) })),
    ...LAST_QUARTER.map((l) => ({ line: l, date: dayIn(lastStart, l.day, lastEnd) })),
    ...THIS_QUARTER.map((l) => ({ line: l, date: dayIn(currentStart, l.day, today) })),
  ];
  const base = lines.map(({ line, date }, i) => entryOf(line, i + 1, date));
  const voided = base.map((e) => e.id === 'demo-e13'
    ? makeEntry({ ...e, status: 'void', voided: { on: e.date, reason: 'Entered twice' } })
    : e);
  const refund = makeEntry({
    id: `demo-e${base.length + 1}`, number: base.length + 1, date: dayIn(currentStart, 8, today), kind: 'expense',
    description: 'Workshop: one refund', categoryId: 'cat-sales', amountMinor: 6000, taxBps: STANDARD, taxMode: 'includes',
    method: 'Transfer', note: 'Corrects the group workshop in the closed quarter.', status: 'active', voided: null, adjustsId: 'demo-e6',
  });
  const closed: readonly QuarterEvent[] = [
    makeQuarterEvent({ id: 'demo-qe1', quarterStart: earlierStart, kind: 'closed', on: lastStart, reason: '' }, FISCAL_START),
    makeQuarterEvent({ id: 'demo-qe2', quarterStart: lastStart, kind: 'closed', on: currentStart, reason: '' }, FISCAL_START),
  ];
  return {
    settings: makeSettings({ businessName: 'Ivy Lane Piano', currency: 'EUR', fiscalStartMonth: FISCAL_START, setupDone: true }),
    counters: makeCounters({ nextEntry: base.length + 2 }),
    rates: [makeRate({ id: 'demo-r1', name: 'Standard', bps: STANDARD }), makeRate({ id: 'demo-r2', name: 'Reduced', bps: REDUCED })],
    categories: STARTER_CATEGORIES.map(makeCategory),
    entries: [...voided, refund],
    quarterEvents: closed,
  };
}
