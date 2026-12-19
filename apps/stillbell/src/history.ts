import { addDays, dayNumber } from './dates.ts';
import type { LogEntry } from './domain.ts';

export interface DayColumn { day: string; minutes: number; isToday: boolean }

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

/** Full English weekday of a YYYY-MM-DD key, from UTC arithmetic (1970-01-01 was a Thursday). Empty when the key is not a day. */
export function weekdayName(day: string): string {
  const n = dayNumber(day);
  if (n === null) return '';
  return WEEKDAYS[(((n + 4) % 7) + 7) % 7] ?? '';
}

/** One-letter English weekday: 'M', 'T', 'W', 'T', 'F', 'S', 'S'. */
export function weekdayLetter(day: string): string {
  return weekdayName(day).charAt(0);
}

/** Seven days ending today, oldest first. Minutes are whole minutes (seconds floored) per day. */
export function weekColumns(log: readonly LogEntry[], today: string): DayColumn[] {
  const seconds = new Map<string, number>();
  for (const e of log) seconds.set(e.day, (seconds.get(e.day) ?? 0) + e.seconds);
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i - 6);
    return { day, minutes: Math.floor((seconds.get(day) ?? 0) / 60), isToday: i === 6 };
  });
}

/**
 * The newest sits first, at most `limit`: by day, newest day first; within a day, the later-saved sit first (the log
 * is appended in save order). The input is never mutated.
 */
export function recentSits(log: readonly LogEntry[], limit: number): LogEntry[] {
  const n = Math.max(0, Math.floor(limit));
  return [...log].reverse().sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0)).slice(0, n);
}
