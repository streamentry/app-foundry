import { addDays, fromEpochDay, inclusiveDays, isLeapYear, toEpochDay, weekdayOf, yearEnd, yearStart, type DateKey } from './dates.ts';
import type { Trip } from './types.ts';
import { lastDay } from './trips.ts';

export interface DayInfo {
  /** Places the person was in that date, primary first (the latest arrival). */
  readonly places: readonly string[];
  /** True when only planned trips cover the date. */
  readonly planned: boolean;
}

/** Physical presence per date in a calendar year. Travel-day rules do not apply here: this is what the person typed. */
export function yearPresence(year: number, trips: readonly Trip[], today: DateKey): Map<DateKey, DayInfo> {
  const from = toEpochDay(yearStart(year));
  const to = toEpochDay(yearEnd(year));
  const found = new Map<number, { place: string; entry: number; planned: boolean }[]>();
  for (const trip of trips) {
    const a = Math.max(from, toEpochDay(trip.entry));
    const b = Math.min(to, toEpochDay(lastDay(trip, today)));
    for (let d = a; d <= b; d += 1) {
      found.set(d, [...(found.get(d) ?? []), { place: trip.place, entry: toEpochDay(trip.entry), planned: trip.planned }]);
    }
  }
  const result = new Map<DateKey, DayInfo>();
  for (const [d, list] of found) {
    const ordered = [...list].sort((x, y) => y.entry - x.entry || x.place.localeCompare(y.place));
    result.set(fromEpochDay(d), { places: [...new Set(ordered.map((o) => o.place))], planned: ordered.every((o) => o.planned) });
  }
  return result;
}

export interface BandSlot { readonly date: DateKey; readonly column: number; readonly row: number }

/** One slot per day of the year: rows are weekdays (Sunday first), columns are weeks. Pure layout, no device calls. */
export function bandLayout(year: number): { slots: BandSlot[]; columns: number; monthColumns: readonly number[] } {
  const offset = weekdayOf(yearStart(year));
  const count = isLeapYear(year) ? 366 : 365;
  const slots: BandSlot[] = [];
  const monthColumns: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const date = addDays(yearStart(year), i);
    const column = Math.floor((i + offset) / 7);
    slots.push({ date, column, row: (i + offset) % 7 });
    if (date.endsWith('-01')) monthColumns.push(column);
  }
  return { slots, columns: Math.floor((count - 1 + offset) / 7) + 1, monthColumns };
}

export interface MonthCount {
  readonly month: number;
  /** Dates in the month on which the person was somewhere (real trips only). */
  readonly days: number;
  readonly byPlace: readonly (readonly [string, number])[];
}

/** Days per month and place for the large-text month list. Real trips only. */
export function monthCounts(year: number, trips: readonly Trip[], today: DateKey): MonthCount[] {
  const presence = yearPresence(year, trips.filter((t) => !t.planned), today);
  return Array.from({ length: 12 }, (_, i) => {
    const prefix = `${year}-${String(i + 1).padStart(2, '0')}-`;
    const per = new Map<string, number>();
    let days = 0;
    for (const [date, info] of presence) {
      if (!date.startsWith(prefix)) continue;
      days += 1;
      for (const place of info.places) per.set(place, (per.get(place) ?? 0) + 1);
    }
    return { month: i + 1, days, byPlace: [...per].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])) };
  });
}

/** Days a trip overlaps with a calendar year (physical presence). */
export function daysInYear(trip: Trip, year: number, today: DateKey): number {
  const a = toEpochDay(trip.entry) > toEpochDay(yearStart(year)) ? trip.entry : yearStart(year);
  const lastD = lastDay(trip, today);
  const b = toEpochDay(lastD) < toEpochDay(yearEnd(year)) ? lastD : yearEnd(year);
  return inclusiveDays(a, b);
}

/** Places that appear in a list of trips, sorted by code. */
export const placesUsed = (trips: readonly Trip[]): string[] => [...new Set(trips.map((t) => t.place))].sort();
