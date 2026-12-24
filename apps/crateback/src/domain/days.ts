/** Calendar days as 'YYYY-MM-DD' strings. Arithmetic runs in UTC so that no time zone or clock change can move a day. */
export type Day = string;

const SHAPE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

function toMs(day: Day): number {
  const m = SHAPE.exec(day);
  if (!m) return Number.NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function fromMs(ms: number): Day {
  return new Date(ms).toISOString().slice(0, 10);
}

/** True only for a real calendar date written with four, two and two digits. */
export function isDay(value: unknown): value is Day {
  if (typeof value !== 'string') return false;
  const ms = toMs(value);
  return Number.isFinite(ms) && fromMs(ms) === value;
}

export function addDays(day: Day, count: number): Day {
  return fromMs(toMs(day) + count * MS_PER_DAY);
}

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: Day, to: Day): number {
  return Math.round((toMs(to) - toMs(from)) / MS_PER_DAY);
}

/** The calendar day a moment falls on where the phone is. */
export function dayOf(date: Date): Day {
  const two = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Local midnight plus `hour`, as a timestamp. */
export function atHour(day: Day, hour: number): number {
  const m = SHAPE.exec(day);
  if (!m) return Number.NaN;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), hour, 0, 0, 0).getTime();
}
