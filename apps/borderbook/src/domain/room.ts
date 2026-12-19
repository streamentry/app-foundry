/**
 * Room from today: the most days in a row a person could stay in a rule's places, starting on `start`, before their
 * own rule goes over its limit. This is arithmetic on the person's own rule and their own real trips, counted the same
 * way as the rest of the app. It is not an official or legal answer.
 */
import { fromEpochDay, toEpochDay, type DateKey } from './dates.ts';
import { countInRange, ruleDays, windowAt } from './counting.ts';
import type { Rule, TravelMode, Trip } from './types.ts';

/** Inclusive epoch-day span. Empty when hi < lo. */
interface Span { readonly lo: number; readonly hi: number }

/** A rule window as of one date of the run, with its end capped at that date (as usedAt does). Epoch days. */
interface DayWindow { readonly start: number; readonly end: number }

/** How far ahead roomFrom looks, in days. */
export const ROOM_HORIZON = 400;

const EMPTY: Span = { lo: 1, hi: 0 };

/**
 * The days a hypothetical stay adds, as one contiguous span with the same endpoint rules as tripDays: the first day
 * counts if arrival does, the last day if departure does, and a one-day stay counts unless the mode is NEITHER.
 */
function staySpan(first: number, n: number, mode: TravelMode): Span {
  if (n === 1) return mode === 'NEITHER' ? EMPTY : { lo: first, hi: first };
  const arrival = mode === 'BOTH' || mode === 'ARRIVAL';
  const departure = mode === 'BOTH' || mode === 'DEPARTURE';
  const span: Span = { lo: first + (arrival ? 0 : 1), hi: first + n - 1 - (departure ? 0 : 1) };
  return span.hi < span.lo ? EMPTY : span;
}

/** Days in use inside the window: base days plus stay days, with a day in both counted once. */
function usedOn(base: readonly number[], span: Span, w: DayWindow): number {
  const fromBase = countInRange(base, w.start, w.end);
  if (span.hi < span.lo) return fromBase;
  const lo = Math.max(span.lo, w.start);
  const hi = Math.min(span.hi, w.end);
  if (hi < lo) return fromBase;
  return fromBase + (hi - lo + 1) - countInRange(base, lo, hi);
}

/** The window for each date of the run, computed once so the search does no date-string work per stay length. */
function dayWindows(rule: Rule, first: number, count: number): DayWindow[] {
  return Array.from({ length: count }, (_, i) => {
    const x = first + i;
    const w = windowAt(rule, fromEpochDay(x));
    return { start: toEpochDay(w.start), end: Math.min(toEpochDay(w.end), x) };
  });
}

/**
 * The largest n (1..horizon) such that a stay of every length 1..n keeps the rule within its limit on every date of the
 * stay. Returns 0 when even one day does not fit, and null when every length up to the horizon fits. Planned trips are
 * ignored, and a real open trip counts through `today`.
 */
export function roomFrom(rule: Rule, trips: readonly Trip[], start: DateKey, today: DateKey, horizon = ROOM_HORIZON): number | null {
  const base = ruleDays(rule, trips.filter((t) => !t.planned), today);
  const first = toEpochDay(start);
  const windows = dayWindows(rule, first, horizon);
  for (let n = 1; n <= horizon; n += 1) {
    const span = staySpan(first, n, rule.travelMode);
    for (let i = 0; i < n; i += 1) {
      if (usedOn(base, span, windows[i] as DayWindow) > rule.limitDays) return n - 1;
    }
  }
  return null;
}
