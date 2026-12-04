/**
 * Calendar dates as local "YYYY-MM-DD" keys. All arithmetic is done on UTC day numbers so
 * daylight-saving transitions can never add or lose a day.
 */

export type DateKey = string;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function assertDateKey(value: string): DateKey {
  const m = DATE_RE.exec(value);
  if (!m) throw new RangeError('Dates must look like 2026-12-04');
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (y < 1900 || y > 2200 || probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) {
    throw new RangeError('That date does not exist');
  }
  return value;
}

/** The device-local calendar date of a moment. */
export function dateKey(date: Date): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local noon on that date, so pickers and notifications never slip across midnight. */
export function fromDateKey(key: DateKey): Date {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 12);
}

/** Calendar-month addition that clamps to the month's last day (Jan 31 + 1 → Feb 28/29). */
export function addMonths(key: DateKey, months: number): DateKey {
  assertDateKey(key);
  if (!Number.isInteger(months)) throw new RangeError('Months must be whole');
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  const targetIndex = (m - 1) + months;
  const ty = y + Math.floor(targetIndex / 12);
  const tm = ((targetIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  return `${ty}-${String(tm + 1).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
}

function utcDay(key: DateKey): number {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d);
}

/** Whole calendar days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((utcDay(to) - utcDay(from)) / 86_400_000);
}

export function isAfter(a: DateKey, b: DateKey): boolean {
  return daysBetween(b, a) > 0;
}

/** A local reminder moment: `leadDays` before `key`, at `hour` o'clock local time. */
export function reminderMoment(key: DateKey, leadDays: number, hour: number): Date {
  const at = fromDateKey(key);
  at.setDate(at.getDate() - leadDays);
  at.setHours(hour, 0, 0, 0);
  return at;
}
