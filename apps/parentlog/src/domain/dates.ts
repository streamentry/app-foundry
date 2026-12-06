/** Calendar dates as `YYYY-MM-DD` keys and entry instants as UTC ISO strings with a stored UTC offset. */

export type DateKey = string;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const MS_MINUTE = 60_000;

export function assertDateKey(value: string): DateKey {
  const m = DATE_RE.exec(value);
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

export function addDays(key: DateKey, days: number): DateKey {
  const base = fromDateKey(key);
  return dateKey(new Date(base.getFullYear(), base.getMonth(), base.getDate() + days, 12));
}

export function newId(prefix: string, now = Date.now(), random = Math.random): string {
  return `${prefix}_${now.toString(36)}${Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0')}`;
}

/** The device's UTC offset in minutes at that instant (east is positive). */
export function offsetMinutesOf(date: Date): number {
  return -date.getTimezoneOffset() || 0;
}

export function startOfMinute(date: Date): Date {
  return new Date(Math.floor(date.getTime() / MS_MINUTE) * MS_MINUTE);
}

/** True for a strict `YYYY-MM-DDTHH:mm:ss.sssZ` instant between 2000 and 2200. */
export function isIsoInstant(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_RE.test(value)) return false;
  const t = Date.parse(value);
  if (Number.isNaN(t)) return false;
  const year = new Date(t).getUTCFullYear();
  return year >= 2000 && year <= 2200 && new Date(t).toISOString() === value;
}

export function assertOffset(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < -840 || value > 840) throw new RangeError('A time zone offset is not valid');
  return value;
}

/** A Date whose UTC fields read as the wall-clock time at the entry's stored offset. */
export function wallClock(iso: string, offsetMin: number): Date {
  return new Date(Date.parse(iso) + offsetMin * MS_MINUTE);
}

/** The calendar day an instant fell on at the entry's own offset. */
export function localDateKey(iso: string, offsetMin: number): DateKey {
  return wallClock(iso, offsetMin).toISOString().slice(0, 10);
}

/** Local noon on the chosen day, or the current time when the chosen day is today. */
export function occurredFromDate(key: DateKey, now: Date): Date {
  return key === dateKey(now) ? now : fromDateKey(key);
}

/** Whole minutes by which the actual time is after the scheduled time, 0 if on or before it. Seconds are ignored. */
export function minutesLate(scheduledIso: string, actualIso: string): number {
  const s = Math.floor(Date.parse(scheduledIso) / MS_MINUTE);
  const a = Math.floor(Date.parse(actualIso) / MS_MINUTE);
  return Math.max(0, a - s);
}

/** A UTC offset in minutes as signed text, for example 420 becomes +07:00. */
export function offsetText(offsetMin: number): string {
  const sign = offsetMin < 0 ? '-' : '+';
  const abs = Math.abs(offsetMin);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}
