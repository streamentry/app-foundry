/** Calendar dates as `YYYY-MM-DD` keys and times as `HH:MM`. Pure helpers with no device or locale dependency. */

export type DateKey = string;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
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

export function assertTime(value: string): string {
  if (typeof value !== 'string' || !TIME_RE.test(value)) throw new RangeError('Times must look like 14:30');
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

const utcDay = (key: DateKey): number => {
  const [y, m, d] = assertDateKey(key).split('-').map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d);
};

/** The date key `days` after (or before, when negative) the given one. */
export function addDays(key: DateKey, days: number): DateKey {
  const t = new Date(utcDay(key) + days * DAY_MS);
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((utcDay(to) - utcDay(from)) / DAY_MS);
}

/** "2026-12" for a date key. */
export function monthKey(key: DateKey): string {
  return assertDateKey(key).slice(0, 7);
}

/** HH:MM for a Date in local time. */
export function timeKey(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function fromTimeKey(time: string, on: Date = new Date()): Date {
  assertTime(time);
  const [h, m] = time.split(':').map(Number) as [number, number];
  return new Date(on.getFullYear(), on.getMonth(), on.getDate(), h, m);
}

export function newId(prefix: string, now = Date.now(), random = Math.random): string {
  return `${prefix}_${now.toString(36)}${Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0')}`;
}
