import type { Day } from './days.ts';
import { holding, stopsOf } from './ledger.ts';
import { MAX_COUNT, type Book, type CrateType, type StopInput } from './types.ts';

export type Way = 'out' | 'back' | 'lost';
export type SlipLine = { readonly out: number; readonly back: number; readonly lost: number };

/** What has been tapped so far at one door. Kept until it is booked or cleared. */
export type Slip = {
  readonly lines: Readonly<Record<string, SlipLine>>;
  readonly note: string;
  /** Null until something is counted; then the day of the first count, unless another day is picked. */
  readonly day: Day | null;
};

const NOTHING: SlipLine = Object.freeze({ out: 0, back: 0, lost: 0 });
export const EMPTY_SLIP: Slip = Object.freeze({ lines: Object.freeze({}), note: '', day: null });

export const lineOf = (slip: Slip, typeId: string): SlipLine => slip.lines[typeId] ?? NOTHING;

export const clampCount = (n: number): number =>
  Number.isFinite(n) ? Math.min(MAX_COUNT, Math.max(0, Math.trunc(n))) : 0;

export function setCount(slip: Slip, typeId: string, way: Way, value: number): Slip {
  return {
    ...slip,
    lines: { ...slip.lines, [typeId]: { ...lineOf(slip, typeId), [way]: clampCount(value) } },
  };
}

export const bump = (slip: Slip, typeId: string, way: Way, by: 1 | -1): Slip =>
  setCount(slip, typeId, way, lineOf(slip, typeId)[way] + by);

export const moved = (slip: Slip): number =>
  Object.values(slip.lines).reduce((a, l) => a + l.out + l.back + l.lost, 0);

/**
 * Pins a slip to the day its first crate was counted, so that midnight neither drops the count nor moves it to the
 * next day. A slip that is empty again lets go of today.
 */
export function touch(slip: Slip, today: Day): Slip {
  const empty = moved(slip) === 0;
  if (!empty && slip.day === null) return { ...slip, day: today };
  return empty && slip.day === today ? { ...slip, day: null } : slip;
}

/** What went out on this customer's last delivery that still counts, for the types that may still go out. */
export function lastDrop(book: Book, customerId: string): Readonly<Record<string, number>> | null {
  if (book.customers.find((c) => c.id === customerId)?.retired ?? true) return null;
  const inUse = new Set(book.types.filter((t) => !t.retired).map((t) => t.id));
  const last = stopsOf(book, customerId).find(
    (s) => s.voidedAt === null && s.lines.some((l) => l.out > 0),
  );
  const outs = (last?.lines ?? [])
    .filter((l) => l.out > 0 && inUse.has(l.typeId))
    .map((l) => [l.typeId, l.out]);
  return outs.length === 0 ? null : Object.fromEntries(outs);
}

/** Sets every Out to the last delivery. Back, Lost, the note and the day are left alone. */
export function sameAsLast(slip: Slip, drop: Readonly<Record<string, number>>): Slip {
  const ids = new Set([...Object.keys(slip.lines), ...Object.keys(drop)]);
  return [...ids].reduce((s, id) => setCount(s, id, 'out', drop[id] ?? 0), slip);
}

export type SlipRow = {
  readonly type: CrateType;
  readonly held: number;
  readonly after: number;
  readonly canOut: boolean;
};

/** The rows of the form: every crate type in use, plus a retired one while this customer holds some or the slip counts some. */
export function slipRows(book: Book, customerId: string, slip: Slip): readonly SlipRow[] {
  const held = holding(book, customerId);
  const retired = book.customers.find((c) => c.id === customerId)?.retired ?? false;
  return [...book.types]
    .filter((t) => {
      const l = lineOf(slip, t.id);
      return !t.retired || (held[t.id] ?? 0) !== 0 || l.out + l.back + l.lost > 0;
    })
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((type) => {
      const now = held[type.id] ?? 0;
      const l = lineOf(slip, type.id);
      return {
        type,
        held: now,
        after: now + l.out - l.back - l.lost,
        canOut: !retired && !type.retired,
      };
    });
}

export function toStop(
  slip: Slip,
  made: {
    readonly stopId: string;
    readonly customerId: string;
    readonly today: Day;
    readonly at: number;
    readonly newId: () => string;
  },
): StopInput {
  return {
    stopId: made.stopId,
    customerId: made.customerId,
    day: slip.day ?? made.today,
    at: made.at,
    note: slip.note,
    lines: Object.entries(slip.lines)
      .filter(([, l]) => l.out + l.back + l.lost > 0)
      .map(([typeId, l]) => ({ id: made.newId(), typeId, ...l })),
  };
}

/** One digit typed on the pad. The first digit replaces what was there; a digit past the limit is ignored. */
export function padDigit(current: number, digit: number, fresh: boolean): number {
  const next = fresh ? digit : current * 10 + digit;
  return next > MAX_COUNT ? current : next;
}

const PAD_OVERHEAD = 2;

/** Fewest touches to enter one count: tapping it up, or a long press, its digits and Set. */
export const touchesFor = (n: number): number =>
  n === 0 ? 0 : Math.min(n, String(n).length + PAD_OVERHEAD);

/** Fewest touches to turn a count that is already there into another: taps either way, or the pad. */
const touchesBetween = (from: number, to: number): number =>
  Math.min(Math.abs(to - from), String(to).length + PAD_OVERHEAD);

/**
 * Fewest touches from the round list to a booked stop: the stub, the counts, Book stop. `last` holds the Out counts of
 * the last delivery, line by line, and allows "Same as last" to be used when that is shorter.
 */
export function touchesToBook(lines: readonly SlipLine[], last?: readonly number[]): number {
  const openAndBook = 2;
  const returned = lines.reduce((a, l) => a + touchesFor(l.back) + touchesFor(l.lost), 0);
  const counted = lines.reduce((a, l) => a + touchesFor(l.out), 0);
  const repeated =
    last === undefined
      ? counted
      : 1 + lines.reduce((a, l, i) => a + touchesBetween(last[i] ?? 0, l.out), 0);
  return openAndBook + returned + Math.min(counted, repeated);
}
