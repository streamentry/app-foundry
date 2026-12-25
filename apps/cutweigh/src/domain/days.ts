/** A day on the calendar where the phone is: YYYY-MM-DD. No clock, no time zone. */
export type Day = string;

const DAY = 86_400_000;
const ofUtc = (ms: number): Day => new Date(ms).toISOString().slice(0, 10);
const utc = (day: Day): number => Date.parse(`${day}T00:00:00Z`);

export const isDay = (v: unknown): v is Day =>
  typeof v === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(v) &&
  !Number.isNaN(utc(v)) &&
  ofUtc(utc(v)) === v;

export function dayOf(at: Date): Day {
  const parts = [at.getMonth() + 1, at.getDate()].map((n) => String(n).padStart(2, '0'));
  return [String(at.getFullYear()).padStart(4, '0'), ...parts].join('-');
}

export const addDays = (day: Day, n: number): Day => ofUtc(utc(day) + n * DAY);
/** Days from the first to the second; below zero when the second is earlier. */
export const daysBetween = (from: Day, to: Day): number => (utc(to) - utc(from)) / DAY;

/** The moment when clocks here show that full hour on that day. */
export function atHour(day: Day, hour: number): number {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, hour).getTime();
}
