const pad = (n: number): string => String(n).padStart(2, '0');
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
/** Days before this cannot have been recorded here. */
const FIRST_YEAR = 2020;

/** The local calendar day of a moment, as YYYY-MM-DD. */
export function dayOf(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parts(day: string): [number, number, number] {
  const m = DAY.exec(day);
  if (!m) throw new RangeError('Not a day.');
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}
/** Noon UTC of the day: far from any clock change, so day arithmetic is exact. */
const noon = (day: string): number => {
  const [y, m, d] = parts(day);
  return Date.UTC(y, m - 1, d, 12);
};
const fromNoon = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

export function isDay(v: unknown): v is string {
  if (typeof v !== 'string' || !DAY.test(v)) return false;
  const [y] = parts(v);
  return y >= FIRST_YEAR && y <= 2200 && fromNoon(noon(v)) === v;
}

export const addDays = (day: string, n: number): string => fromNoon(noon(day) + n * 86_400_000);
export const daysBetween = (from: string, to: string): number =>
  Math.round((noon(to) - noon(from)) / 86_400_000);
/** A season is a calendar year. */
export const seasonOf = (day: string): number => parts(day)[0];
export const monthOf = (day: string): string => day.slice(0, 7);
export const monthDay = (day: string): string => `${day.slice(5, 7)}${day.slice(8, 10)}`;
/** 0 is Sunday. */
export const weekdayOf = (day: string): number => new Date(noon(day)).getUTCDay();
/** The Monday on or before the day. */
export const weekStart = (day: string): string => addDays(day, -((weekdayOf(day) + 6) % 7));
/** A local moment on the day. */
export function atHour(day: string, hour: number): number {
  const [y, m, d] = parts(day);
  return new Date(y, m - 1, d, hour, 0, 0, 0).getTime();
}
