import type { Day } from './types.ts';

const DAY_MS = 86_400_000;
const two = (n: number): string => String(n).padStart(2, '0');

export const dayOf = (at: Date): Day =>
  `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;

/** Days are counted in UTC, where none is 23 or 25 hours long. */
const count = (day: Day): number => Math.round(Date.parse(`${day}T00:00:00Z`) / DAY_MS);

export function isDay(v: unknown): v is Day {
  if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v)) return false;
  const at = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().startsWith(v);
}

export const addDays = (day: Day, n: number): Day =>
  new Date((count(day) + n) * DAY_MS).toISOString().slice(0, 10);

/** Negative when `b` is the earlier one. */
export const daysBetween = (a: Day, b: Day): number => count(b) - count(a);

/** The moment when the clock in the hall shows this minute of that day. */
export function momentOf(day: Day, minute: number): number {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return new Date(year, month - 1, date, 0, minute).getTime();
}

export const minuteOf = (at: Date): number => at.getHours() * 60 + at.getMinutes();
