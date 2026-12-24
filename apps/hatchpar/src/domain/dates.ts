/** Local calendar dates as YYYY-MM-DD. Arithmetic runs in UTC, so daylight saving never shifts a day. */
const utc = (date: string): number => Date.parse(`${date}T00:00:00Z`);
const DAY = 86_400_000;

export function isDate(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const t = utc(v);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === v;
}
export function dateOf(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const addDays = (date: string, n: number): string => new Date(utc(date) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string): number => Math.round((utc(to) - utc(from)) / DAY);
/** 0 is Sunday. */
export const weekday = (date: string): number => new Date(utc(date)).getUTCDay();
/** The moment a local date and minute of the day fall on this phone's clock. */
export function atLocal(date: string, minute: number): number {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 0, minute).getTime();
}

const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
export const weekdayName = (date: string): string => NAMES[weekday(date)]!;
/** Day and month in words: 9/12 is a different day in different countries. */
export const shortDate = (date: string): string => `${Number(date.slice(8))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;
export function dateText(date: string, today: string): string {
  const n = daysBetween(today, date);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  const y = date.slice(0, 4);
  return `${weekdayName(date).slice(0, 3)} ${shortDate(date)}${y === today.slice(0, 4) ? '' : ` ${y}`}`;
}
