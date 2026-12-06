/**
 * Day counting. Every count is of distinct local dates, inclusive of both ends, using the rule's own travel-day mode.
 * Nothing here knows any country's rules: limits and windows are whatever the person entered.
 */
import { addDays, toEpochDay, yearEnd, yearOf, yearStart, type DateKey } from './dates.ts';
import type { Rule, RuleState, TravelMode, Trip } from './types.ts';

const countsArrival = (mode: TravelMode): boolean => mode === 'BOTH' || mode === 'ARRIVAL';
const countsDeparture = (mode: TravelMode): boolean => mode === 'BOTH' || mode === 'DEPARTURE';

/**
 * Epoch days a trip contributes under a travel-day mode. Days strictly between entry and exit always count.
 * The entry day counts if arrival does, the exit day if departure does. A same-day trip is both an arrival and a
 * departure, so it counts unless the mode is NEITHER. An open trip runs through `today` and has no departure day.
 */
export function tripDays(trip: Pick<Trip, 'entry' | 'exit'>, mode: TravelMode, today: DateKey): number[] {
  const first = toEpochDay(trip.entry);
  const open = trip.exit === null;
  const last = open ? toEpochDay(today) : toEpochDay(trip.exit as DateKey);
  if (last < first) return [];
  if (!open && first === last) return countsArrival(mode) || countsDeparture(mode) ? [first] : [];
  const days: number[] = [];
  for (let d = first; d <= last; d += 1) {
    if (d === first && !countsArrival(mode)) continue;
    if (d === last && !open && !countsDeparture(mode)) continue;
    days.push(d);
  }
  return days;
}

/** Sorted distinct epoch days on which the person was in any of the rule's places. */
export function ruleDays(rule: Rule, trips: readonly Trip[], today: DateKey): number[] {
  const set = new Set<number>();
  for (const trip of trips) {
    if (!rule.places.includes(trip.place)) continue;
    for (const d of tripDays(trip, rule.travelMode, today)) set.add(d);
  }
  return [...set].sort((a, b) => a - b);
}

export interface DateWindow { readonly start: DateKey; readonly end: DateKey }

/** The window as of a date. ROLLING: [asOf - (N - 1), asOf]. CALENDAR_YEAR: Jan 1 to Dec 31 of that year. FIXED: as entered. */
export function windowAt(rule: Rule, asOf: DateKey): DateWindow {
  const w = rule.window;
  if (w.type === 'ROLLING') return { start: addDays(asOf, -(w.days - 1)), end: asOf };
  if (w.type === 'CALENDAR_YEAR') return { start: yearStart(yearOf(asOf)), end: yearEnd(yearOf(asOf)) };
  return { start: w.start, end: w.end };
}

function lowerBound(sorted: readonly number[], value: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((sorted[mid] as number) < value) lo = mid + 1; else hi = mid;
  }
  return lo;
}

/** Days in sorted `days` within [from, to] (epoch days, inclusive). */
export function countInRange(days: readonly number[], from: number, to: number): number {
  return to < from ? 0 : lowerBound(days, to + 1) - lowerBound(days, from);
}

/** Days used in the window as of `asOf`. Days after `asOf` are never counted, so planned days stay out until they arrive. */
export function usedAt(rule: Rule, days: readonly number[], asOf: DateKey): number {
  const w = windowAt(rule, asOf);
  return countInRange(days, toEpochDay(w.start), Math.min(toEpochDay(w.end), toEpochDay(asOf)));
}

/** WITHIN above `nearDays` left, NEAR from 1 to `nearDays`, AT_LIMIT at 0, OVER below 0. */
export function ruleState(left: number, nearDays: number): RuleState {
  if (left < 0) return 'OVER';
  if (left === 0) return 'AT_LIMIT';
  return left <= nearDays ? 'NEAR' : 'WITHIN';
}

export interface RuleSummary {
  readonly rule: Rule;
  readonly used: number;
  /** Negative when over. */
  readonly left: number;
  readonly state: RuleState;
  readonly window: DateWindow;
}

/** Used and left for one rule today, from real (not planned) trips only. */
export function summarizeRule(rule: Rule, trips: readonly Trip[], today: DateKey, nearDays: number): RuleSummary {
  const real = trips.filter((t) => !t.planned);
  const used = usedAt(rule, ruleDays(rule, real, today), today);
  const left = rule.limitDays - used;
  return { rule, used, left, state: ruleState(left, nearDays), window: windowAt(rule, today) };
}

export function summarizeRules(rules: readonly Rule[], trips: readonly Trip[], today: DateKey, nearDays: number): RuleSummary[] {
  return rules.map((r) => summarizeRule(r, trips, today, nearDays));
}

/** "over by 3", "0 left", "109 left". */
export function leftText(left: number): string {
  return left < 0 ? `over by ${-left}` : `${left} left`;
}
