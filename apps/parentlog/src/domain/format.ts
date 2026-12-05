import { fromDateKey, wallClock, type DateKey } from './dates.ts';

/** Locale-aware date and time text. The stored offset is applied first, so a report made later shows the original local time. */

const DATE_TIME: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' };
const TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' };
const DAY: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' };

function fallback(iso: string, offsetMin: number, withTime: boolean): string {
  const text = wallClock(iso, offsetMin).toISOString();
  return withTime ? `${text.slice(0, 10)} ${text.slice(11, 16)}` : text.slice(0, 10);
}

function safeFormat(options: Intl.DateTimeFormatOptions, date: Date, locale: string | undefined, plain: string): string {
  try {
    return new Intl.DateTimeFormat(locale, options).format(date);
  } catch {
    return plain;
  }
}

export function formatDateTime(iso: string, offsetMin: number, locale?: string): string {
  return safeFormat(DATE_TIME, wallClock(iso, offsetMin), locale, fallback(iso, offsetMin, true));
}

export function formatTime(iso: string, offsetMin: number, locale?: string): string {
  return safeFormat(TIME, wallClock(iso, offsetMin), locale, fallback(iso, offsetMin, true).slice(11));
}

export function formatDay(iso: string, offsetMin: number, locale?: string): string {
  return safeFormat(DAY, wallClock(iso, offsetMin), locale, fallback(iso, offsetMin, false));
}

/** A day heading such as "Saturday, Dec 5, 2026" from a date key. */
export function formatDayHeading(key: DateKey, locale?: string): string {
  return safeFormat({ weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' }, fromDateKey(key), locale, key);
}

/** Short weekday such as "Sat" from a date key. */
export function formatWeekday(key: DateKey, locale?: string): string {
  return safeFormat({ weekday: 'short' }, fromDateKey(key), locale, key.slice(8));
}
