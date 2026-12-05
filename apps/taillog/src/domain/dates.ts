/**
 * Calendar maths on date keys (YYYY-MM-DD). Every function works on whole calendar days in UTC, so a
 * daylight-saving change or the device time zone can never move a date.
 */

export type DateKey = string;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

function parts(key: DateKey): readonly [number, number, number] {
  const m = DATE_RE.exec(key);
  if (!m) throw new RangeError('Dates must look like 2026-12-04');
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

export function assertDateKey(value: string): DateKey {
  const [y, mo, d] = parts(value);
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (y < 1900 || y > 2200 || probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) {
    throw new RangeError('That date does not exist');
  }
  return value;
}

/** The device-local calendar date of a Date, as a key. */
export function dateKey(date: Date): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local noon on that day, so DST shifts never move it to another date. */
export function fromDateKey(key: DateKey): Date {
  const [y, m, d] = parts(assertDateKey(key));
  return new Date(y, m - 1, d, 12);
}

function utcDay(key: DateKey): number {
  const [y, m, d] = parts(assertDateKey(key));
  return Date.UTC(y, m - 1, d);
}

function fromUtcDay(ms: number): DateKey {
  const d = new Date(ms);
  return `${String(d.getUTCFullYear()).padStart(4, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/** Whole calendar days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((utcDay(to) - utcDay(from)) / DAY_MS);
}

export function addDays(key: DateKey, days: number): DateKey {
  return fromUtcDay(utcDay(key) + days * DAY_MS);
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Calendar-month addition that clamps to the last day of the target month (Jan 31 + 1 month = Feb 28 or 29). */
export function addMonths(key: DateKey, months: number): DateKey {
  const [y, m, d] = parts(assertDateKey(key));
  const index = m - 1 + months;
  const ty = y + Math.floor(index / 12);
  const tm = ((index % 12) + 12) % 12;
  const day = Math.min(d, daysInMonth(ty, tm + 1));
  return `${String(ty).padStart(4, '0')}-${String(tm + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** The last day of the month that contains `key`. */
export function endOfMonth(key: DateKey): DateKey {
  const [y, m] = parts(assertDateKey(key));
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(daysInMonth(y, m)).padStart(2, '0')}`;
}

export function isLeapYear(year: number): boolean {
  return daysInMonth(year, 2) === 29;
}
