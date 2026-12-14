/**
 * Human-readable day labels for the UI. Stored data and exports keep ISO date keys; these helpers
 * only change how a date is shown on screen. Pure functions; Intl is used for month names.
 */
import { daysBetween, fromDateKey, type DateKey } from './roster.ts';

/** "today", "yesterday", "3 days ago", "tomorrow" or "in 3 days", relative to `today`. */
export function relativeDays(key: DateKey, today: DateKey): string {
  const d = daysBetween(key, today);
  if (d === 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d > 1) return `${d} days ago`;
  if (d === -1) return 'tomorrow';
  return `in ${-d} days`;
}

/** Short day and month, e.g. "4 Dec". Adds the year only when it differs from `today`'s year. */
export function formatDay(key: DateKey, today: DateKey, locale?: string): string {
  try {
    const sameYear = key.slice(0, 4) === today.slice(0, 4);
    const options: Intl.DateTimeFormatOptions = sameYear
      ? { day: 'numeric', month: 'short' }
      : { day: 'numeric', month: 'short', year: 'numeric' };
    return new Intl.DateTimeFormat(locale, options).format(fromDateKey(key));
  } catch {
    return key;
  }
}

/** Short day with its relative label, e.g. "4 Dec · 10 days ago". */
export function formatDayRelative(key: DateKey, today: DateKey, locale?: string): string {
  return `${formatDay(key, today, locale)} · ${relativeDays(key, today)}`;
}
