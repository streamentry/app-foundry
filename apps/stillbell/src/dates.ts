/** Local calendar day as YYYY-MM-DD. Watering days follow the device's own date. */
export function dayKey(date: Date): string {
  if (Number.isNaN(date.getTime())) throw new RangeError('Invalid date');
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Day number (days since 1970-01-01) of a YYYY-MM-DD key, or null when it is not a real calendar day. */
export function dayNumber(key: string): number | null {
  const m = DAY.exec(key);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = Date.UTC(y, mo - 1, d);
  const back = new Date(t);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  return Math.round(t / 86_400_000);
}

export function isDayKey(key: string): boolean {
  return dayNumber(key) !== null;
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  const a = dayNumber(from);
  const b = dayNumber(to);
  if (a === null || b === null) throw new RangeError('Invalid day');
  return b - a;
}

export function addDays(key: string, days: number): string {
  const n = dayNumber(key);
  if (n === null || !Number.isInteger(days)) throw new RangeError('Invalid day');
  const d = new Date((n + days) * 86_400_000);
  return [d.getUTCFullYear(), String(d.getUTCMonth() + 1).padStart(2, '0'), String(d.getUTCDate()).padStart(2, '0')].join('-');
}
