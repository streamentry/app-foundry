import type { Day } from './types.ts';

const two = (n: number): string => String(n).padStart(2, '0');
export const dayOf = (d: Date): Day =>
  `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

const parts = (day: Day): [number, number, number] => {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return [y, m, d];
};

export function isDay(v: unknown): v is Day {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = parts(v);
  const back = new Date(Date.UTC(y, m - 1, d));
  return back.getUTCMonth() === m - 1 && back.getUTCDate() === d;
}

/** The moment it is `hour` o'clock on that day, where the phone is. Follows clock changes. */
export function at(day: Day, hour: number): number {
  const [y, m, d] = parts(day);
  return new Date(y, m - 1, d, hour).getTime();
}
export function plus(day: Day, days: number): Day {
  const [y, m, d] = parts(day);
  return dayOf(new Date(y, m - 1, d + days, 12));
}
export function between(from: Day, to: Day): number {
  const [a, b] = [parts(from), parts(to)];
  return Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86_400_000);
}
/** "25 Dec 2026": no order of day and month to mix up. */
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
export function sayDay(day: Day): string {
  const [y, m, d] = parts(day);
  return `${d} ${MONTHS[m - 1] ?? ''} ${y}`;
}
