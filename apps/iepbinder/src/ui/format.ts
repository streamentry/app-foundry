import { formatCurrency, fromDateKey, fromTimeKey } from '../domain/index.ts';

/** "$1,234.56" using the binder currency. Display follows the device; storage, CSV and reports keep ".". */
export const money = (minor: number, currency: string): string => formatCurrency(minor, currency);

export const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** "Dec 5, 2026" in the device's language. */
export function showDate(key: string): string {
  try {
    return fromDateKey(key).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return key;
  }
}

/** "Dec 5" without the year, for dense rows. */
export function showDay(key: string): string {
  try {
    return fromDateKey(key).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return key;
  }
}

/** "2:30 PM" or "14:30" following the device. */
export function showTime(time: string): string {
  try {
    return fromTimeKey(time).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  } catch {
    return time;
  }
}
