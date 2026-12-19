import { dayNumber } from './dates.ts';

/** "Tue 16 Dec" in the device's own language and calendar. */
export function niceDay(key: string): string {
  const n = dayNumber(key);
  if (n === null) return key;
  const d = new Date(n * 86_400_000);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

/** "16 Dec" in the device's own language and calendar. */
export function shortDay(key: string): string {
  const n = dayNumber(key);
  if (n === null) return key;
  const d = new Date(n * 86_400_000);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/** 9 -> "9:00 AM" (or "09:00" on 24-hour devices). */
export function hourLabel(hour: number): string {
  return new Date(2026, 0, 1, hour, 0).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function agoLabel(days: number): string {
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`;
}
