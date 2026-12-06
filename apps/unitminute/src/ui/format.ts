import { formatCurrency } from '../domain/index.ts';

/** "$1,234.56" using the chosen currency. Display follows the device; storage and CSV keep ".". */
export const money = (minor: number, currency: string): string => formatCurrency(minor, currency);

/** Whole numbers through Intl so digits follow the device locale. */
export function count(n: number): string {
  try {
    return new Intl.NumberFormat().format(n);
  } catch {
    return String(n);
  }
}

export const plural = (n: number, one: string, many: string): string => `${count(n)} ${n === 1 ? one : many}`;

/** "1:05:09" or "5:09". */
export function formatClock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h > 0 ? `${h}:` : ''}${String(m).padStart(h > 0 ? 2 : 1, '0')}:${String(s).padStart(2, '0')}`;
}
