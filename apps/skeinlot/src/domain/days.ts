/** A calendar day where the phone is, as YYYY-MM-DD. */
export type Day = string;

const two = (n: number): string => String(n).padStart(2, '0');
const DAY_MS = 86_400_000;

export const dayOf = (at: Date): Day =>
  `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;

/** Counts days without clocks, so that summer time cannot shift one. */
const serial = (day: Day): number => Date.parse(`${day}T00:00:00Z`) / DAY_MS;

export function isDay(v: unknown): v is Day {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const at = Date.parse(`${v}T00:00:00Z`);
  return !Number.isNaN(at) && new Date(at).toISOString().slice(0, 10) === v;
}

export const addDays = (day: Day, n: number): Day =>
  new Date((serial(day) + n) * DAY_MS).toISOString().slice(0, 10);

/** Days from `a` to `b`; negative when `b` is earlier. */
export const daysBetween = (a: Day, b: Day): number => serial(b) - serial(a);

/** The moment a clock on the wall shows this hour on that day. */
export function atHour(day: Day, hour: number): number {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return new Date(y, m - 1, d, hour).getTime();
}
