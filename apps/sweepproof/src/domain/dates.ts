/** ISO local dates (YYYY-MM-DD) and 7-bit weekday masks. Calendar maths is done in UTC so DST never shifts a day. */

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;
export const MAX_RANGE_DAYS = 3660;

export function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const m = DATE_PATTERN.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

export function assertDateKey(value: unknown, label: string): string {
  if (!isDateKey(value)) throw new RangeError(`${label} must be a date (YYYY-MM-DD)`);
  return value;
}

const pad = (n: number, w = 2): string => String(n).padStart(w, '0');

/** The device-local calendar date of an instant or Date. */
export function dateKey(when: Date | number): string {
  const d = typeof when === 'number' ? new Date(when) : when;
  return `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function utcOf(key: string): number {
  const m = DATE_PATTERN.exec(key);
  if (!m) throw new RangeError('Invalid date');
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** Local-midnight Date for pickers and formatting. */
export function fromDateKey(key: string): Date {
  const m = DATE_PATTERN.exec(key);
  if (!m) throw new RangeError('Invalid date');
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function addDays(key: string, days: number): string {
  const t = new Date(utcOf(key) + days * MS_PER_DAY);
  return `${pad(t.getUTCFullYear(), 4)}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** 0 = Sunday ... 6 = Saturday. */
export function weekdayOf(key: string): number {
  return new Date(utcOf(key)).getUTCDay();
}

export const compareDates = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
export const maxDate = (a: string, b: string): string => (a >= b ? a : b);
export const minDate = (a: string, b: string): string => (a <= b ? a : b);

/** Every date from `from` to `to` inclusive, ascending. Empty if from is after to. Capped for safety. */
export function eachDate(from: string, to: string): string[] {
  const days = Math.round((utcOf(to) - utcOf(from)) / MS_PER_DAY) + 1;
  if (days <= 0) return [];
  if (days > MAX_RANGE_DAYS) throw new RangeError(`Date range is longer than ${MAX_RANGE_DAYS} days`);
  return Array.from({ length: days }, (_, i) => addDays(from, i));
}

/** First and last date of the month containing `key`. */
export function monthRange(key: string): { from: string; to: string } {
  const [y = 0, m = 1] = key.split('-').map(Number);
  const first = `${pad(y, 4)}-${pad(m)}-01`;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: first, to: `${pad(y, 4)}-${pad(m)}-${pad(last)}` };
}

// Weekday masks: bit n set means weekday n (0 = Sunday) is expected.
export const MASK_NONE = 0;
export const MASK_ALL = 127;
export const MASK_MON_FRI = 0b0111110;

export const isWeekdayMask = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= MASK_ALL;
export const hasWeekday = (mask: number, weekday: number): boolean => (mask & (1 << weekday)) !== 0;
export const toggleWeekday = (mask: number, weekday: number): number => mask ^ (1 << weekday);
export const weekdaysIn = (mask: number): number[] => [0, 1, 2, 3, 4, 5, 6].filter((d) => hasWeekday(mask, d));

/** Weekday numbers in display order for a week that starts on `start` (0 Sunday, 1 Monday, 6 Saturday). */
export function weekOrder(start: number): number[] {
  return Array.from({ length: 7 }, (_, i) => (start + i) % 7);
}
