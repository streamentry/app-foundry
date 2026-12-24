import { isDay } from './days.ts';
import { lineKey } from './names.ts';
import { MOST_WEIGHT, MOST_MONEY } from './typed.ts';
import { KINDS, type Line, type LineKind, type Money, type Test, type Unit } from './types.ts';

export const MOST_TESTS = 2_000;
export const MOST_LINES = 60;
export const LONGEST = { name: 60, symbol: 4, note: 500, id: 64 } as const;

/** What is wrong with a test, in the order in which it is looked at. */
export type Flaw = 'name' | 'weight' | 'cost' | 'price' | 'date' | 'too-many' | 'shape';

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown, most: number): v is string => typeof v === 'string' && v.length <= most;
const whole = (v: unknown, least: number, most: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= least && v <= most;

export const isUnit = (v: unknown): v is Unit => v === 'kg' || v === 'lb';
export function readMoneyStyle(v: unknown): Money | null {
  if (!isRecord(v) || !text(v.symbol, LONGEST.symbol)) return null;
  return v.decimals === 0 || v.decimals === 2 ? { symbol: v.symbol, decimals: v.decimals } : null;
}

/** One line, without control characters: they cannot be typed, and each takes six bytes in a file. */
const oneLine = (v: unknown): v is string => text(v, LONGEST.name) && !/\p{Cc}/u.test(v);
const isName = (v: unknown): v is string => oneLine(v) && v.trim() !== '';
const isNote = (v: unknown): v is string => text(v, LONGEST.note) && !/[^\P{Cc}\n]/u.test(v);
/** A cut has a price or none; zero would be both. A by-product that is given away has the price zero. */
function isPrice(kind: LineKind, v: unknown): v is number | null {
  if (kind === 'waste') return v === null;
  if (kind === 'byproduct') return whole(v, 0, MOST_MONEY);
  return v === null || whole(v, 1, MOST_MONEY);
}

type Read<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly why: Flaw };
const bad = (why: Flaw): { readonly ok: false; readonly why: Flaw } => ({ ok: false, why });

/** A line rebuilt from its known parts, or what is wrong with it. */
export function readLine(v: unknown): Read<Line> {
  if (!isRecord(v) || !text(v.id, LONGEST.id) || v.id === '') return bad('shape');
  const kind = KINDS.find((k) => k === v.kind);
  if (!kind) return bad('shape');
  const { id, name, weight, price } = v;
  if (!isName(name)) return bad('name');
  if (!whole(weight, 1, MOST_WEIGHT)) return bad('weight');
  if (!isPrice(kind, price)) return bad('price');
  return { ok: true, value: { id, kind, name, weight, price } };
}

export function readTest(v: unknown): Read<Test> {
  if (!isRecord(v)) return bad('shape');
  const { id, item, supplier, date, weight, cost, unit, status, closedOn, touchedOn, note } = v;
  const money = readMoneyStyle(v.money);
  if (!text(id, LONGEST.id) || id === '' || !oneLine(supplier)) return bad('shape');
  if (!isNote(note) || !isUnit(unit) || money === null) return bad('shape');
  if (!isName(item)) return bad('name');
  if (!whole(weight, 1, MOST_WEIGHT)) return bad('weight');
  if (!whole(cost, 0, MOST_MONEY)) return bad('cost');
  if (!isDay(date) || !isDay(touchedOn)) return bad('date');
  if (status !== 'open' && status !== 'closed') return bad('shape');
  if (closedOn !== null && !isDay(closedOn)) return bad('date');
  if (!whole(v.createdAt, 0, Number.MAX_SAFE_INTEGER) || !Array.isArray(v.lines))
    return bad('shape');
  if (v.lines.length > MOST_LINES) return bad('too-many');
  // A closed ticket has a closing day and something on it.
  if (status === 'closed' && (closedOn === null || v.lines.length === 0)) return bad('shape');
  const lines: Line[] = [];
  for (const raw of v.lines) {
    const line = readLine(raw);
    if (!line.ok) return line;
    lines.push(line.value);
  }
  if (new Set(lines.map((l) => l.id)).size < lines.length) return bad('shape');
  // Tubs of one cut share its price. A file that says otherwise was not written by this app.
  const prices = new Map(lines.map((l) => [lineKey(l), l.price]));
  if (lines.some((l) => prices.get(lineKey(l)) !== l.price)) return bad('price');
  const { createdAt } = v;
  return {
    ok: true,
    value: {
      id,
      item,
      supplier,
      date,
      weight,
      cost,
      unit,
      money,
      status,
      closedOn,
      touchedOn,
      note,
      lines,
      createdAt,
    },
  };
}

export type BookFlaw = Flaw | 'twice';
/** All tests or none. */
export function checkTests(
  v: unknown,
): { ok: true; tests: readonly Test[] } | { ok: false; why: BookFlaw } {
  if (!Array.isArray(v)) return { ok: false, why: 'shape' };
  if (v.length > MOST_TESTS) return { ok: false, why: 'too-many' };
  const tests: Test[] = [];
  for (const raw of v) {
    const read = readTest(raw);
    if (!read.ok) return read;
    tests.push(read.value);
  }
  if (new Set(tests.map((t) => t.id)).size < tests.length) return { ok: false, why: 'twice' };
  return { ok: true, tests };
}
