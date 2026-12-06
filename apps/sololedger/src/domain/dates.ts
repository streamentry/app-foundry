/** Calendar dates as `YYYY-MM-DD` keys. Pure helpers, no device or locale dependencies. */

export type DateKey = string;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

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

/** Year and 1-based month of a date key. */
export function yearMonth(key: DateKey): { readonly year: number; readonly month: number } {
  assertDateKey(key);
  return { year: Number(key.slice(0, 4)), month: Number(key.slice(5, 7)) };
}

export function monthStartKey(year: number, month: number): DateKey {
  const total = year * 12 + (month - 1);
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-01`;
}

export function lastDayOfMonth(year: number, month: number): DateKey {
  const day = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const total = year * 12 + (month - 1);
  return `${String(Math.floor(total / 12)).padStart(4, '0')}-${String((total % 12) + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function newId(prefix: string, now = Date.now(), random = Math.random): string {
  return `${prefix}_${now.toString(36)}${Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0')}`;
}
