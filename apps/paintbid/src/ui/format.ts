import { formatCurrency } from '../domain/index.ts';

/** "$1,234.56" using the quote's currency. Always two decimals so it matches the stored cents. */
export const money = (minor: number, currency: string): string => formatCurrency(minor, currency);
