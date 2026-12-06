import { fromDateKey } from '../domain/index.ts';

/** Dates and times follow the device locale and its 12/24-hour setting. */
export const formatDate = (key: string, withYear = true): string =>
  fromDateKey(key).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });

export const formatShortDate = (key: string): string => fromDateKey(key).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export const formatTime = (ms: number): string => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

/** Minutes since midnight as a locale time. */
export const formatClock = (minutes: number): string => {
  const d = new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
};

export const formatWindow = (start: number | null, end: number | null): string | null =>
  start === null || end === null ? null : `${formatClock(start)} to ${formatClock(end)}`;

/** "1 h 05 min" or "45 min". */
export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
}

/** Running timer text: "1:05:09" or "5:09". */
export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/** Locale weekday name for a weekday number (0 = Sunday). 2026-12-06 is a Sunday. */
export const weekdayName = (weekday: number, style: 'short' | 'long' = 'short'): string =>
  new Date(2026, 11, 6 + weekday).toLocaleDateString(undefined, { weekday: style });

/** The time-of-day part of an instant as minutes since midnight. */
export const minutesOfDay = (d: Date): number => d.getHours() * 60 + d.getMinutes();
