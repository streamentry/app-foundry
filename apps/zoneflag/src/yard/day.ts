import type { Day } from './types.ts';

const two = (n: number): string => String(n).padStart(2, '0');

/** The local calendar day of a moment. */
export function dayOf(ms: number): Day {
  const d = new Date(ms);
  return `${String(d.getFullYear()).padStart(4, '0')}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

const parts = (day: Day): readonly [number, number, number] => [
  Number(day.slice(0, 4)),
  Number(day.slice(5, 7)),
  Number(day.slice(8, 10)),
];
/** Days are counted in UTC, where every day has 24 hours. */
const serial = (day: Day): number => {
  const [y, m, d] = parts(day);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};

export function isDay(value: unknown): value is Day {
  if (typeof value !== 'string' || !/^(19|20)\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  return new Date(serial(value) * 86_400_000).toISOString().slice(0, 10) === value;
}

export const daysBetween = (from: Day, to: Day): number => serial(to) - serial(from);
export const addDays = (day: Day, n: number): Day =>
  new Date((serial(day) + n) * 86_400_000).toISOString().slice(0, 10);

/** A full hour on a day, on the clock of this phone. */
export function momentOf(day: Day, hour: number): number {
  const [y, m, d] = parts(day);
  return new Date(y, m - 1, d, hour).getTime();
}
export const dateOf = (day: Day): Date => new Date(momentOf(day, 12));

export function sayDay(day: Day, locale?: string): string {
  return dateOf(day).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/** "today", "yesterday", "12 days ago", "3 months ago". */
export function ago(day: Day, today: Day): string {
  const n = daysBetween(day, today);
  if (n <= 0) return 'today';
  if (n === 1) return 'yesterday';
  if (n < 60) return `${n} days ago`;
  if (n < 730) return `${Math.floor(n / 30.44)} months ago`;
  return `${Math.floor(n / 365.25)} years ago`;
}
