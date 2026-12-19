import { convert } from './convert.ts';
import { entryFromNumber, entryValue, isEntry, press, type Key } from './entry.ts';
import { CATEGORIES, category, categoryOf, isCategoryId, isUnitId, type CategoryId, type UnitId } from './units.ts';

export type Side = 'from' | 'to';
export interface Pair { readonly from: UnitId; readonly to: UnitId }

/** Significant digits shown in results. */
export const PRECISIONS = [4, 6, 10] as const;
export type Precision = (typeof PRECISIONS)[number];

/** Everything Swapscale saves, as one versioned record. */
export interface ConverterState {
  readonly v: 1;
  readonly category: CategoryId;
  readonly entry: string;
  /** The last pair used in each category, so switching back restores it. */
  readonly pairs: Readonly<Record<CategoryId, Pair>>;
  readonly precision: Precision;
}

function defaultPairs(): Record<CategoryId, Pair> {
  const out = {} as Record<CategoryId, Pair>;
  for (const c of CATEGORIES) out[c.id] = { from: c.defaultPair[0], to: c.defaultPair[1] };
  return out;
}

export const INITIAL: ConverterState = { v: 1, category: 'length', entry: '1', pairs: defaultPairs(), precision: 6 };

function validPair(c: CategoryId, raw: unknown): Pair | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { from, to } = raw as Record<string, unknown>;
  if (!isUnitId(from) || !isUnitId(to) || from === to) return null;
  if (categoryOf(from) !== c || categoryOf(to) !== c) return null;
  return { from, to };
}

/**
 * Reads saved state. Anything unreadable falls back field by field to the defaults, so a damaged
 * record never blocks the converter. `ok` is false when the text was present but not a usable record.
 */
export function parseState(raw: string | null): { state: ConverterState; ok: boolean } {
  if (raw === null) return { state: INITIAL, ok: true };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { state: INITIAL, ok: false };
  }
  if (typeof data !== 'object' || data === null || (data as { v?: unknown }).v !== 1) return { state: INITIAL, ok: false };
  const x = data as Record<string, unknown>;
  const pairs = defaultPairs();
  const savedPairs = typeof x.pairs === 'object' && x.pairs !== null ? (x.pairs as Record<string, unknown>) : {};
  for (const c of CATEGORIES) pairs[c.id] = validPair(c.id, savedPairs[c.id]) ?? pairs[c.id];
  const cat = isCategoryId(x.category) ? x.category : INITIAL.category;
  let entry = isEntry(x.entry) ? x.entry : INITIAL.entry;
  if (entry.startsWith('-') && !category(cat).signed) entry = entry.slice(1);
  const precision = PRECISIONS.includes(x.precision as Precision) ? (x.precision as Precision) : INITIAL.precision;
  return { state: { v: 1, category: cat, entry, pairs, precision }, ok: true };
}

export function currentPair(state: ConverterState): Pair {
  return state.pairs[state.category];
}

export function pressKey(state: ConverterState, key: Key): ConverterState {
  if (key === 'sign' && !category(state.category).signed) return state;
  const entry = press(state.entry, key);
  return entry === state.entry ? state : { ...state, entry };
}

/** Switches category. A negative entry is dropped to its magnitude where negatives make no sense. */
export function selectCategory(state: ConverterState, id: CategoryId): ConverterState {
  if (id === state.category) return state;
  const entry = state.entry.startsWith('-') && !category(id).signed ? state.entry.slice(1) : state.entry;
  return { ...state, category: id, entry };
}

/**
 * Sets one side's unit. Picking the unit already on the other side swaps the two, so a pair never
 * converts a unit to itself.
 */
export function selectUnit(state: ConverterState, side: Side, id: UnitId): ConverterState {
  if (categoryOf(id) !== state.category) return state;
  const pair = currentPair(state);
  const other: Side = side === 'from' ? 'to' : 'from';
  let next: Pair;
  if (pair[side] === id) return state;
  if (pair[other] === id) next = { from: pair.to, to: pair.from };
  else next = side === 'from' ? { from: id, to: pair.to } : { from: pair.from, to: id };
  return { ...state, pairs: { ...state.pairs, [state.category]: next } };
}

/**
 * Swaps direction and carries the shown result over as the new amount, so "2 cups = 473.176 mL" becomes
 * "473.176 mL = 2 cups". When the result has no value (a zero fuel figure), the amount stays as typed.
 */
export function swap(state: ConverterState): ConverterState {
  const pair = currentPair(state);
  const result = convert(entryValue(state.entry), pair.from, pair.to);
  const signed = category(state.category).signed;
  let entry = result.kind === 'value' ? entryFromNumber(result.value, state.precision) : state.entry;
  if (!signed && entry.startsWith('-')) entry = entry.slice(1);
  return { ...state, entry, pairs: { ...state.pairs, [state.category]: { from: pair.to, to: pair.from } } };
}

export function setPrecision(state: ConverterState, precision: Precision): ConverterState {
  return precision === state.precision ? state : { ...state, precision };
}
