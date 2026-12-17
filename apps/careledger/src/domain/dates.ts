/**
 * Calendar dates as `YYYY-MM-DD` keys. Pure helpers for storage and arithmetic, with no device or locale dependencies.
 * The display helpers `dateLabel` and `monthLabel` are the only exceptions: they accept a locale for formatting
 * and must be used for text shown to people, never for stored or exported values.
 */

export type DateKey = string;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_RE = /^(\d{4})-(\d{2})$/;
const DAY_MS = 86_400_000;

export function assertDateKey(value: string): DateKey {
  const m = typeof value === 'string' ? DATE_RE.exec(value) : null;
  if (!m) throw new RangeError('Dates must look like 2026-12-05');
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (y < 1900 || y > 2200 || probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) {
    throw new RangeError('That date does not exist');
  }
  return value;
}

/** Today (or any date) as a local calendar key. */
export function dateKey(date: Date): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local noon on that day, so DST shifts never move it to another date. */
export function fromDateKey(key: DateKey): Date {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 12);
}

function parts(key: DateKey): readonly [number, number, number] {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return [y, m, d];
}

const fromUtc = (ms: number): DateKey => {
  const d = new Date(ms);
  return `${String(d.getUTCFullYear()).padStart(4, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};

/** Whole calendar days from `from` to `to` (negative when `to` is earlier). Local dates, so no DST drift. */
export function daysBetween(from: DateKey, to: DateKey): number {
  const [fy, fm, fd] = parts(from);
  const [ty, tm, td] = parts(to);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / DAY_MS);
}

export function addDays(key: DateKey, days: number): DateKey {
  const [y, m, d] = parts(key);
  return fromUtc(Date.UTC(y, m - 1, d) + days * DAY_MS);
}

export function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Moves a date by whole months, keeping `anchorDay` and clamping to the month's last day (31 Jan + 1 month is 28 Feb). */
export function addMonthsClamped(key: DateKey, months: number, anchorDay: number): DateKey {
  const [y, m] = parts(key);
  const index = y * 12 + (m - 1) + months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  const day = Math.min(anchorDay, lastDayOfMonth(year, month));
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** The calendar month a date falls in, as `YYYY-MM`. */
export function monthOf(key: DateKey): string {
  assertDateKey(key);
  return key.slice(0, 7);
}

export function assertMonthKey(value: string): string {
  const m = MONTH_RE.exec(value);
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) throw new RangeError('Months must look like 2026-12');
  return value;
}

export function shiftMonth(month: string, delta: number): string {
  assertMonthKey(month);
  const [y, m] = month.split('-').map(Number) as [number, number];
  const index = y * 12 + (m - 1) + delta;
  return `${String(Math.floor(index / 12)).padStart(4, '0')}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/** "Dec 5, 2026" in the given locale (device locale when undefined). Formats in UTC so a date never shifts by timezone. Returns the key unchanged if it is not a valid date or Intl fails. */
export function dateLabel(key: string, locale?: string): string {
  try {
    const [y, m, d] = parts(assertDateKey(key));
    return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
  } catch {
    return key;
  }
}

/** "December 2026" for `2026-12`. Same fallbacks. */
export function monthLabel(month: string, locale?: string): string {
  try {
    assertMonthKey(month);
    const [y, m] = month.split('-').map(Number) as [number, number];
    const first = new Date(0);
    first.setUTCFullYear(y, m - 1, 1);
    return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(first);
  } catch {
    return month;
  }
}

export function newId(prefix: string, now = Date.now(), random = Math.random): string {
  return `${prefix}_${now.toString(36)}${Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0')}`;
}
