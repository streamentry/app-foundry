/** A calendar day on the owner's wall, "2026-12-31". Sorting the text sorts the days. */
export type Day = string;

const DAY_MS = 86_400_000;
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const two = (n: number): string => String(n).padStart(2, '0');

/** Noon in Greenwich stands for the day: far from any clock change, so counting is plain arithmetic. */
const count = (day: Day): number => Math.floor(Date.parse(`${day}T12:00:00Z`) / DAY_MS);
const fromCount = (n: number): Day => new Date(n * DAY_MS).toISOString().slice(0, 10);

export function isDay(v: unknown): v is Day {
  if (typeof v !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(v)) return false;
  const n = count(v);
  return Number.isFinite(n) && fromCount(n) === v;
}

export const dayOf = (moment: Date): Day =>
  `${moment.getFullYear()}-${two(moment.getMonth() + 1)}-${two(moment.getDate())}`;
export const plus = (day: Day, days: number): Day => fromCount(count(day) + days);
export const gap = (from: Day, to: Day): number => count(to) - count(from);

/** The moment at which the clock on the wall shows this hour on this day. */
export function momentOf(day: Day, hour: number): number {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return new Date(y, m - 1, d, hour).getTime();
}

export const fullDay = (day: Day): string => {
  const [y, m, d] = day.split('-').map(Number);
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${y}`;
};
/** "31 Dec", with the year only when it is not this one. */
export const sayDay = (day: Day, today: Day): string =>
  day.slice(0, 4) === today.slice(0, 4) ? fullDay(day).slice(0, -5) : fullDay(day);

export const sayDays = (n: number): string => `${n} ${n === 1 ? 'day' : 'days'}`;
export const sayLeft = (days: number): string =>
  days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
