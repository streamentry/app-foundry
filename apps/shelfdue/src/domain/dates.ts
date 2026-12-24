/** A calendar date as the shop reads it off the pack: YYYY-MM-DD, with no time and no time zone. */
export type Day = string;
export type DateOrder = 'DMY' | 'MDY';

const pad = (n: number): string => String(n).padStart(2, '0');
const build = (y: number, m: number, d: number): Day => `${y}-${pad(m)}-${pad(d)}`;
/** Noon UTC of a day: far enough from midnight that no clock change moves it. */
const noon = (day: Day): number =>
  Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)), 12);

/** Stock dated before this is a typing slip. */
const FIRST_YEAR = 2020;
const LAST_YEAR = 2099;

function real(y: number, m: number, d: number): boolean {
  if (y < FIRST_YEAR || y > LAST_YEAR || m < 1 || m > 12 || d < 1) return false;
  return d <= new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function isDay(v: unknown): v is Day {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  return real(Number(v.slice(0, 4)), Number(v.slice(5, 7)), Number(v.slice(8, 10)));
}

/** The date on the wall calendar of this phone at that moment. */
export function dayOf(ms: number): Day {
  const d = new Date(ms);
  return build(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export function addDays(day: Day, n: number): Day {
  const d = new Date(noon(day) + n * 86_400_000);
  return build(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export const daysBetween = (from: Day, to: Day): number =>
  Math.round((noon(to) - noon(from)) / 86_400_000);

export const monthOf = (day: Day): string => day.slice(0, 7);
/** 0 is Sunday. */
export const weekdayOf = (day: Day): number => new Date(noon(day)).getUTCDay();

/** How far back a four-digit date may lie: stock found late on the shelf is still this year's. */
const LATE_DAYS = 30;

export type Read = { readonly day: Day } | { readonly problem: 'short' | 'wrong' };

/**
 * Reads a date typed as digits only, in the order printed on packs in this shop. Four digits are day and month:
 * the year is the first one that puts the date no more than thirty days behind today. Six and eight digits end
 * in a two- or four-digit year.
 */
export function readDigits(digits: string, order: DateOrder, today: Day): Read {
  if (!/^\d*$/.test(digits)) return { problem: 'wrong' };
  if (digits.length !== 4 && digits.length !== 6 && digits.length !== 8)
    return { problem: 'short' };
  const a = Number(digits.slice(0, 2));
  const b = Number(digits.slice(2, 4));
  const d = order === 'DMY' ? a : b;
  const m = order === 'DMY' ? b : a;
  if (digits.length > 4) {
    const y = digits.length === 6 ? 2000 + Number(digits.slice(4)) : Number(digits.slice(4));
    return real(y, m, d) ? { day: build(y, m, d) } : { problem: 'wrong' };
  }
  const earliest = addDays(today, -LATE_DAYS);
  const start = Number(earliest.slice(0, 4));
  // Eight years always contain a leap year, so 29 February finds one.
  for (let y = start; y <= start + 8; y += 1) {
    if (real(y, m, d) && build(y, m, d) >= earliest) return { day: build(y, m, d) };
  }
  return { problem: 'wrong' };
}

/** The digits that `readDigits` would turn back into this day, for editing a saved date. */
export function digitsOf(day: Day, order: DateOrder, today: Day): string {
  const d = day.slice(8, 10);
  const m = day.slice(5, 7);
  const short = order === 'DMY' ? d + m : m + d;
  const back = readDigits(short, order, today);
  return 'day' in back && back.day === day ? short : short + day.slice(0, 4);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const monthShort = (day: Day): string => MONTHS[Number(day.slice(5, 7)) - 1] ?? '';
export const dayNumber = (day: Day): string => String(Number(day.slice(8, 10)));
export const weekdayName = (day: Day): string => WEEKDAYS[weekdayOf(day)] ?? '';
/** "December 2026" from "2026-12". */
export const monthName = (month: string): string =>
  `${LONG_MONTHS[Number(month.slice(5, 7)) - 1] ?? ''} ${month.slice(0, 4)}`;
export const monthWord = (month: string): string =>
  LONG_MONTHS[Number(month.slice(5, 7)) - 1] ?? '';

/** A date as printed in this shop. The year appears only when it is not the current one. */
export function showDay(day: Day, order: DateOrder, today: Day): string {
  const d = dayNumber(day);
  const m = monthShort(day);
  const y = day.slice(0, 4);
  const sameYear = y === today.slice(0, 4);
  if (order === 'DMY') return sameYear ? `${d} ${m}` : `${d} ${m} ${y}`;
  return sameYear ? `${m} ${d}` : `${m} ${d}, ${y}`;
}

/** The month before or after "2026-12". */
export function shiftMonth(month: string, by: number): string {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + by;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}
