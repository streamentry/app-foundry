import { formatAccounting, formatCurrency, fromDateKey, spokenMoney } from '../domain/index.ts';

/** Ledger figure: "$1,234.56", with a negative in the locale's accounting form where the device has one. */
export const money = (minor: number, currency: string): string => formatAccounting(minor, currency);

/** Plain currency without accounting brackets, for form previews. */
export const plainMoney = (minor: number, currency: string): string => formatCurrency(minor, currency);

export const spoken = spokenMoney;

export const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** "05 Dec" in the device language. */
export function shortDate(key: string): string {
  try {
    return fromDateKey(key).toLocaleDateString(undefined, { day: '2-digit', month: 'short' });
  } catch {
    return key.slice(5);
  }
}

/** "5 December 2026" in the device language, for spoken labels and headings. */
export function longDate(key: string): string {
  try {
    return fromDateKey(key).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return key;
  }
}
