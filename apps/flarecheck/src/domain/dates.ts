/** Calendar-date helpers. A DateKey is a plain `YYYY-MM-DD` string with no time zone. */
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
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 12);
}

function utcDay(key: DateKey): number {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d);
}

function fromUtcDay(ms: number): DateKey {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/** Whole calendar days from `from` to `to` (negative when `to` is earlier). DST-safe. */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((utcDay(to) - utcDay(from)) / 86_400_000);
}

export function addDays(key: DateKey, days: number): DateKey {
  return fromUtcDay(utcDay(key) + days * 86_400_000);
}

/** Calendar-month addition that clamps to the month's last day (Jan 31 + 1 gives Feb 28 or 29). */
export function addMonths(key: DateKey, months: number): DateKey {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  const targetIndex = (m - 1) + months;
  const ty = y + Math.floor(targetIndex / 12);
  const tm = ((targetIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  return `${ty}-${String(tm + 1).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
}
