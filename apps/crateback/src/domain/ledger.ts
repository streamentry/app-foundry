import { daysBetween, isDay, type Day } from './days.ts';
import {
  MAX_COUNT,
  MAX_NAME,
  MAX_NOTE,
  type Book,
  type CrateType,
  type Customer,
  type Entry,
  type Stop,
  type StopInput,
} from './types.ts';

export type LedgerCode =
  | 'customer_not_found'
  | 'type_not_found'
  | 'stop_not_found'
  | 'empty_stop'
  | 'bad_count'
  | 'bad_day'
  | 'future_day'
  | 'duplicate_type'
  | 'duplicate_stop'
  | 'retired_no_out'
  | 'empty_name'
  | 'duplicate_name'
  | 'bad_deposit'
  | 'bad_owned';

export class LedgerError extends Error {
  readonly code: LedgerCode;
  constructor(code: LedgerCode) {
    super(code);
    this.name = 'LedgerError';
    this.code = code;
  }
}

export const EMPTY_BOOK: Book = Object.freeze({
  types: Object.freeze([]),
  customers: Object.freeze([]),
  entries: Object.freeze([]),
});

const sameName = (a: string, b: string): boolean =>
  a.trim().toLowerCase() === b.trim().toLowerCase();
const isCount = (n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= MAX_COUNT;

function upsert<T extends { readonly id: string }>(list: readonly T[], item: T): readonly T[] {
  return list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [...list, item];
}

function cleanName(
  name: string,
  others: readonly { readonly id: string; readonly name: string }[],
  id: string,
): string {
  const trimmed = name.trim().slice(0, MAX_NAME);
  if (trimmed === '') throw new LedgerError('empty_name');
  if (others.some((o) => o.id !== id && sameName(o.name, trimmed)))
    throw new LedgerError('duplicate_name');
  return trimmed;
}

/** Adds or replaces a crate type. */
export function saveType(book: Book, type: CrateType): Book {
  const name = cleanName(type.name, book.types, type.id);
  if (
    type.depositMinor !== null &&
    !(Number.isInteger(type.depositMinor) && type.depositMinor >= 0)
  ) {
    throw new LedgerError('bad_deposit');
  }
  if (type.owned !== null && !(Number.isInteger(type.owned) && type.owned >= 0))
    throw new LedgerError('bad_owned');
  return { ...book, types: upsert(book.types, { ...type, name }) };
}

/** Adds or replaces a customer. */
export function saveCustomer(book: Book, customer: Customer): Book {
  const name = cleanName(customer.name, book.customers, customer.id);
  return {
    ...book,
    customers: upsert(book.customers, {
      ...customer,
      name,
      note: customer.note.trim().slice(0, MAX_NOTE),
    }),
  };
}

const live = (book: Book): readonly Entry[] => book.entries.filter((e) => e.voidedAt === null);

/** Crates the book says a customer holds, by type. A type at zero is left out; below zero means more came back than went out. */
export function holding(book: Book, customerId: string): Record<string, number> {
  const sums: Record<string, number> = {};
  for (const e of live(book)) {
    if (e.customerId !== customerId) continue;
    sums[e.typeId] = (sums[e.typeId] ?? 0) + e.out - e.back - e.lost;
  }
  return Object.fromEntries(Object.entries(sums).filter(([, n]) => n !== 0));
}

function validate(book: Book, stop: StopInput, today: Day): void {
  const customer = book.customers.find((c) => c.id === stop.customerId);
  if (!customer) throw new LedgerError('customer_not_found');
  if (!isDay(stop.day)) throw new LedgerError('bad_day');
  if (daysBetween(today, stop.day) > 0) throw new LedgerError('future_day');
  if (book.entries.some((e) => e.stopId === stop.stopId)) throw new LedgerError('duplicate_stop');
  const seen = new Set<string>();
  let moved = 0;
  for (const line of stop.lines) {
    const type = book.types.find((t) => t.id === line.typeId);
    if (!type) throw new LedgerError('type_not_found');
    if (seen.has(line.typeId)) throw new LedgerError('duplicate_type');
    seen.add(line.typeId);
    if (!isCount(line.out) || !isCount(line.back) || !isCount(line.lost))
      throw new LedgerError('bad_count');
    if (line.out > 0 && (customer.retired || type.retired)) throw new LedgerError('retired_no_out');
    moved += line.out + line.back + line.lost;
  }
  if (moved === 0) throw new LedgerError('empty_stop');
}

/** Records one stop. Lines with nothing on them are dropped. Throws a LedgerError naming the first problem. */
export function addStop(book: Book, stop: StopInput, today: Day): Book {
  validate(book, stop, today);
  const note = stop.note.trim().slice(0, MAX_NOTE);
  const added: Entry[] = stop.lines
    .filter((l) => l.out + l.back + l.lost > 0)
    .map((l) => ({
      id: l.id,
      stopId: stop.stopId,
      customerId: stop.customerId,
      typeId: l.typeId,
      day: stop.day,
      at: stop.at,
      out: l.out,
      back: l.back,
      lost: l.lost,
      note,
      voidedAt: null,
    }));
  return { ...book, entries: [...book.entries, ...added] };
}

export type OverReturn = { readonly typeId: string; readonly held: number; readonly after: number };

/** Lines that would leave the customer below zero. A warning to confirm, not a refusal: the book may simply be behind. */
export function checkStop(book: Book, stop: StopInput): readonly OverReturn[] {
  const held = holding(book, stop.customerId);
  return stop.lines
    .map((l) => ({
      typeId: l.typeId,
      held: held[l.typeId] ?? 0,
      after: (held[l.typeId] ?? 0) + l.out - l.back - l.lost,
    }))
    .filter((w) => w.after < 0 && w.after < w.held);
}

/** Strikes a stop out. Its lines stay in the record and in the CSV, marked voided. */
export function voidStop(book: Book, stopId: string, at: number): Book {
  if (!book.entries.some((e) => e.stopId === stopId && e.voidedAt === null))
    throw new LedgerError('stop_not_found');
  return {
    ...book,
    entries: book.entries.map((e) => (e.stopId === stopId ? { ...e, voidedAt: at } : e)),
  };
}

const byTime = (a: Entry, b: Entry): number =>
  a.day === b.day ? a.at - b.at : a.day < b.day ? -1 : 1;

/** A customer's stops, newest first, voided ones included. */
export function stopsOf(book: Book, customerId: string): readonly Stop[] {
  const stops = new Map<string, Stop>();
  for (const e of [...book.entries].filter((x) => x.customerId === customerId).sort(byTime)) {
    const line = { id: e.id, typeId: e.typeId, out: e.out, back: e.back, lost: e.lost };
    const known = stops.get(e.stopId);
    stops.set(
      e.stopId,
      known
        ? { ...known, lines: [...known.lines, line] }
        : {
            stopId: e.stopId,
            customerId,
            day: e.day,
            at: e.at,
            note: e.note,
            lines: [line],
            voidedAt: e.voidedAt,
          },
    );
  }
  return [...stops.values()].reverse();
}

type Lot = { readonly day: Day; readonly left: number };

/**
 * Deliveries of one type that are still out, oldest first.
 * Returns and losses come off the oldest deliveries first; an over-return is used up by later deliveries.
 */
function openLots(book: Book, customerId: string, typeId: string): readonly Lot[] {
  const lots: { day: Day; left: number }[] = [];
  let credit = 0;
  const lines = live(book)
    .filter((e) => e.customerId === customerId && e.typeId === typeId)
    .sort(byTime);
  for (const e of lines) {
    let incoming = e.out;
    const used = Math.min(credit, incoming);
    credit -= used;
    incoming -= used;
    if (incoming > 0) lots.push({ day: e.day, left: incoming });
    let returned = e.back + e.lost;
    while (returned > 0 && lots.length > 0) {
      const first = lots[0];
      if (!first) break;
      const take = Math.min(first.left, returned);
      first.left -= take;
      returned -= take;
      if (first.left === 0) lots.shift();
    }
    credit += returned;
  }
  return lots;
}

/** The day the oldest crate still out was delivered, or null when none is out. */
export function oldestOutDay(book: Book, customerId: string, typeId: string): Day | null {
  return openLots(book, customerId, typeId)[0]?.day ?? null;
}

/** How many of the crates a customer holds have been out for at least `limitDays`, all types together. */
export function crateDue(book: Book, customerId: string, today: Day, limitDays: number): number {
  return book.types
    .flatMap((t) => openLots(book, customerId, t.id))
    .filter((lot) => daysBetween(lot.day, today) >= limitDays)
    .reduce((a, lot) => a + lot.left, 0);
}

/** Splits the book by customer once, so that work done per customer does not read every line each time. */
function pages(book: Book): (customerId: string) => Book {
  const own = new Map<string, Entry[]>();
  for (const e of book.entries) {
    const list = own.get(e.customerId);
    if (list) list.push(e);
    else own.set(e.customerId, [e]);
  }
  return (customerId) => ({ ...book, entries: own.get(customerId) ?? [] });
}

/** Crates past the limit with all of these customers together. */
export function cratesDue(
  book: Book,
  customerIds: readonly string[],
  today: Day,
  limitDays: number,
): number {
  const pageOf = pages(book);
  return customerIds.reduce((a, id) => a + crateDue(pageOf(id), id, today, limitDays), 0);
}

export type HoldingRow = {
  readonly customerId: string;
  readonly name: string;
  readonly retired: boolean;
  readonly byType: Record<string, number>;
  /** Sum over types, over-returns included. */
  readonly total: number;
  readonly oldestDay: Day | null;
};

/** The round list: customers still holding crates by longest wait, then the rest by name. Retired customers show only while the book is not square. */
export function holdings(book: Book): readonly HoldingRow[] {
  const pageOf = pages(book);
  const rows = book.customers.map((c): HoldingRow => {
    const page = pageOf(c.id);
    const byType = holding(page, c.id);
    const days = Object.keys(byType)
      .map((typeId) => oldestOutDay(page, c.id, typeId))
      .filter((d): d is Day => d !== null)
      .sort();
    return {
      customerId: c.id,
      name: c.name,
      retired: c.retired,
      byType,
      total: Object.values(byType).reduce((a, n) => a + n, 0),
      oldestDay: days[0] ?? null,
    };
  });
  const name = (a: HoldingRow, b: HoldingRow): number => a.name.localeCompare(b.name);
  const waiting = rows
    .filter((r) => r.oldestDay !== null)
    .sort((a, b) =>
      a.oldestDay === b.oldestDay
        ? b.total - a.total || name(a, b)
        : (a.oldestDay ?? '') < (b.oldestDay ?? '')
          ? -1
          : 1,
    );
  const rest = rows
    .filter((r) => r.oldestDay === null && (!r.retired || Object.keys(r.byType).length > 0))
    .sort(name);
  return [...waiting, ...rest];
}

/** The one total of the round: crates with customers and how many customers hold them. Over-returns are not set against it. */
export function outNow(rows: readonly HoldingRow[]): {
  readonly crates: number;
  readonly customers: number;
} {
  const held = rows
    .map((r) => Object.values(r.byType).reduce((a, n) => a + Math.max(0, n), 0))
    .filter((n) => n > 0);
  return { crates: held.reduce((a, n) => a + n, 0), customers: held.length };
}

export type OverdueRow = HoldingRow & { readonly days: number };

/** Customers whose oldest crate has been out for at least `limitDays`, longest first. */
export function overdue(book: Book, today: Day, limitDays: number): readonly OverdueRow[] {
  return holdings(book)
    .filter((r) => r.oldestDay !== null)
    .map((r) => ({ ...r, days: daysBetween(r.oldestDay ?? today, today) }))
    .filter((r) => r.days >= limitDays);
}

export type FleetRow = {
  readonly typeId: string;
  readonly name: string;
  readonly retired: boolean;
  /** With customers now, as the Round counts it. */
  readonly out: number;
  /** Came back beyond what the book says went out. Shown on its own: it does not make other customers' crates fewer. */
  readonly over: number;
  readonly lost: number;
  readonly owned: number | null;
  /** Owned minus out minus lost, when the owned count is known. */
  readonly yard: number | null;
};

export function fleet(book: Book): readonly FleetRow[] {
  const entries = live(book);
  const rows = holdings({
    ...book,
    customers: book.customers.map((c) => ({ ...c, retired: false })),
  });
  return [...book.types]
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((t) => {
      const mine = entries.filter((e) => e.typeId === t.id);
      const held = rows.map((r) => r.byType[t.id] ?? 0);
      const out = held.reduce((a, n) => a + Math.max(0, n), 0);
      const over = held.reduce((a, n) => a + Math.max(0, -n), 0);
      const lost = mine.reduce((a, e) => a + e.lost, 0);
      return {
        typeId: t.id,
        name: t.name,
        retired: t.retired,
        out,
        over,
        lost,
        owned: t.owned,
        yard: t.owned === null ? null : t.owned - out - lost,
      };
    });
}

export type HeldValue = { readonly minor: number; readonly unpriced: number };

/** Reference value of crates held, for one customer or everyone. Crates of a type with no value are counted in `unpriced`. */
export function heldValue(book: Book, customerId?: string): HeldValue {
  const ids = customerId === undefined ? book.customers.map((c) => c.id) : [customerId];
  let minor = 0;
  let unpriced = 0;
  for (const id of ids) {
    for (const [typeId, count] of Object.entries(holding(book, id))) {
      if (count <= 0) continue;
      const deposit = book.types.find((t) => t.id === typeId)?.depositMinor ?? null;
      if (deposit === null) unpriced += count;
      else minor += count * deposit;
    }
  }
  return { minor, unpriced };
}

/** The day of the newest stop that still counts, or null. */
export function lastStopDay(book: Book): Day | null {
  const days = live(book)
    .map((e) => e.day)
    .sort();
  return days.at(-1) ?? null;
}
