/** Date-key helpers. All dates are plain `YYYY-MM-DD` strings so time zones and DST never move a date. */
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

export function dateKey(date: Date): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local noon on that day, so DST shifts never move it to another date. */
export function fromDateKey(key: DateKey): Date {
  const [y, m, d] = parts(key);
  return new Date(y, m - 1, d, 12);
}

function parts(key: DateKey): [number, number, number] {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return [y, m, d];
}

function utcDay(key: DateKey): number {
  const [y, m, d] = parts(key);
  return Date.UTC(y, m - 1, d);
}

function fromUtcDay(ms: number): DateKey {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/** Whole calendar days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((utcDay(to) - utcDay(from)) / 86_400_000);
}

export function addDays(key: DateKey, days: number): DateKey {
  return fromUtcDay(utcDay(key) + days * 86_400_000);
}

/** Calendar-month addition that clamps to the month's last day (Jan 31 + 1 gives Feb 28 or 29). */
export function addMonths(key: DateKey, months: number): DateKey {
  const [y, m, d] = parts(key);
  const index = m - 1 + months;
  const ty = y + Math.floor(index / 12);
  const tm = ((index % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  return `${ty}-${String(tm + 1).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
}

/** `YYYY-MM` of a date key. */
export function monthKey(key: DateKey): string {
  assertDateKey(key);
  return key.slice(0, 7);
}

export function startOfMonth(key: DateKey): DateKey {
  return `${monthKey(key)}-01`;
}

export function endOfMonth(key: DateKey): DateKey {
  return addDays(addMonths(startOfMonth(key), 1), -1);
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

export function monthName(key: DateKey): string {
  const [, m] = parts(key);
  return MONTHS[m - 1] ?? '';
}

export function newId(prefix: string, now = Date.now(), random = Math.random): string {
  return `${prefix}_${now.toString(36)}${Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0')}`;
}
