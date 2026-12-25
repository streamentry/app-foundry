/** Days are calendar days on this phone, written YYYY-MM-DD. Moments are milliseconds. */
export type Day = string;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n: number): string => String(n).padStart(2, '0');

function parts(day: Day): readonly [number, number, number] {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return [y, m, d];
}
export function dayOf(ms: number): Day {
  const d = new Date(ms);
  return `${String(d.getFullYear()).padStart(4, '0')}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
export function at(day: Day, hour: number, minute = 0): number {
  const [y, m, d] = parts(day);
  return new Date(y, m - 1, d, hour, minute).getTime();
}
/** Counted at noon, so that a change of clocks never skips or repeats a day. */
export const plusDays = (day: Day, n: number): Day => {
  const [y, m, d] = parts(day);
  return dayOf(new Date(y, m - 1, d + n, 12).getTime());
};
const DAY_MS = 86_400_000;
export function daysBetween(from: Day, to: Day): number {
  const utc = (day: Day): number => {
    const [y, m, d] = parts(day);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(to) - utc(from)) / DAY_MS);
}

/** "25 Dec 2026", without the year when it is the year of `near`. */
export function sayDay(day: Day, near?: Day): string {
  const [y, m, d] = parts(day);
  const short = `${d} ${MONTHS[m - 1] ?? ''}`;
  return near !== undefined && near.slice(0, 4) === day.slice(0, 4) ? short : `${short} ${y}`;
}
export function sayTime(ms: number): string {
  const d = new Date(ms);
  const hour = d.getHours();
  return `${hour % 12 === 0 ? 12 : hour % 12}:${two(d.getMinutes())} ${hour < 12 ? 'AM' : 'PM'}`;
}
export const sayStamp = (ms: number): string => `${sayDay(dayOf(ms))}, ${sayTime(ms)}`;
/** For tables: "2026-12-25 08:10". */
export function plainStamp(ms: number): string {
  const d = new Date(ms);
  return `${dayOf(ms)} ${two(d.getHours())}:${two(d.getMinutes())}`;
}
/** With the offset that the phone had on that day: summer and winter differ. */
export const sayFullStamp = (ms: number): string => `${sayStamp(ms)} (${sayZone(ms)})`;
export function sayZone(ms: number): string {
  const east = -new Date(ms).getTimezoneOffset();
  const size = Math.abs(east);
  return `UTC${east < 0 ? '-' : '+'}${two(Math.floor(size / 60))}:${two(size % 60)}`;
}

const AFTERNOON = 17;
/** Five in the afternoon of the next calendar day: when most hires are due. */
export const nextAfternoon = (from: number): number => at(plusDays(dayOf(from), 1), AFTERNOON);

export type Due = { readonly at: number; readonly days: number; readonly over: boolean } | null;
export const dueOf = (dueAt: number | null, now: number): Due =>
  dueAt === null
    ? null
    : { at: dueAt, days: daysBetween(dayOf(now), dayOf(dueAt)), over: dueAt < now };

export function sayDue(due: Due): string {
  if (due === null) return 'No return time';
  const { days, over } = due;
  if (days === 0) return over ? `Over since ${sayTime(due.at)}` : `Due today, ${sayTime(due.at)}`;
  if (days === 1) return `Due tomorrow, ${sayTime(due.at)}`;
  if (days > 1) return `Due in ${days} days`;
  return days === -1 ? '1 day over' : `${-days} days over`;
}
