import { fromEpochDay, inclusiveDays, toEpochDay, type DateKey } from './dates.ts';
import type { Trip } from './types.ts';

const FAR_FUTURE = 10 ** 9;

/** Inclusive epoch-day range a trip occupies for overlap checks. An open trip has no end. */
export function tripRange(trip: Pick<Trip, 'entry' | 'exit'>): readonly [number, number] {
  return [toEpochDay(trip.entry), trip.exit === null ? FAR_FUTURE : toEpochDay(trip.exit)];
}

/** The first trip in the same place whose dates overlap the candidate (either end inclusive), or null. */
export function findTripConflict(candidate: Trip, others: readonly Trip[]): Trip | null {
  const [a, b] = tripRange(candidate);
  for (const other of others) {
    if (other.id === candidate.id || other.place !== candidate.place) continue;
    const [c, d] = tripRange(other);
    if (a <= d && c <= b) return other;
  }
  return null;
}

/** Throws on the first pair of trips that overlap in the same place. Sorting keeps this O(n log n) for 1,500+ trips. */
export function assertNoOverlaps(trips: readonly Trip[]): void {
  const byPlace = new Map<string, Trip[]>();
  for (const t of trips) byPlace.set(t.place, [...(byPlace.get(t.place) ?? []), t]);
  for (const group of byPlace.values()) {
    const sorted = [...group].sort((x, y) => toEpochDay(x.entry) - toEpochDay(y.entry));
    let reach = -Infinity;
    for (const t of sorted) {
      const [start, end] = tripRange(t);
      if (start <= reach) throw new RangeError(`Two trips in ${t.place} overlap`);
      reach = Math.max(reach, end);
    }
  }
}

/** Plain-words description for an inline message: "FR, 2026-03-01 to 2026-03-10" or "FR, from 2026-03-01 (still there)". */
export function describeTrip(trip: Pick<Trip, 'place' | 'entry' | 'exit' | 'planned'>): string {
  const span = trip.exit === null ? `from ${trip.entry} (still there)` : `${trip.entry} to ${trip.exit}`;
  return `${trip.place}, ${span}${trip.planned ? ' (planned)' : ''}`;
}

/** Inclusive days a trip covers, through `today` when open. Physical presence only: no travel-day rules. */
export function tripLength(trip: Pick<Trip, 'entry' | 'exit'>, today: DateKey): number {
  return inclusiveDays(trip.entry, trip.exit ?? today);
}

export const lastDay = (trip: Pick<Trip, 'entry' | 'exit'>, today: DateKey): DateKey =>
  trip.exit ?? (toEpochDay(today) >= toEpochDay(trip.entry) ? today : fromEpochDay(toEpochDay(trip.entry)));

/** A new copy of an open trip that ends on `date`. Only a trip the person is still on can be ended, and never before it began. */
export function endTripOn(trip: Trip, date: DateKey): Trip {
  if (trip.exit !== null || trip.planned) throw new Error('Only a trip you are still on can be ended.');
  if (toEpochDay(date) < toEpochDay(trip.entry)) throw new Error('The exit date cannot be before the entry date.');
  return { ...trip, exit: date };
}

/** The calendar span of a trip as one sentence, or null when the dates are out of order. Not a rule count: travel-day modes do not apply. */
export function tripSpanText(trip: Pick<Trip, 'entry' | 'exit' | 'planned'>, today: DateKey): string | null {
  if (trip.exit !== null && toEpochDay(trip.exit) < toEpochDay(trip.entry)) return null;
  if (trip.exit === null) {
    if (trip.planned || toEpochDay(today) < toEpochDay(trip.entry)) return null;
    const soFar = inclusiveDays(trip.entry, today);
    return `${soFar} ${soFar === 1 ? 'day' : 'days'} so far, through today`;
  }
  const n = inclusiveDays(trip.entry, trip.exit);
  return n === 1 ? '1 calendar day: entry and exit on the same date' : `${n} calendar days, entry and exit dates included`;
}

/** The exit date the picker starts on when "Still there" is switched off: today, unless the trip has not begun yet. */
export function defaultExit(entry: DateKey, today: DateKey): DateKey {
  return toEpochDay(today) >= toEpochDay(entry) ? today : entry;
}

/** Newest first. */
export function sortTrips(trips: readonly Trip[]): Trip[] {
  return [...trips].sort((a, b) => toEpochDay(b.entry) - toEpochDay(a.entry) || a.place.localeCompare(b.place) || a.id.localeCompare(b.id));
}
