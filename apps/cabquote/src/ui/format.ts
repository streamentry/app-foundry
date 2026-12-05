import { formatCurrency } from '../domain/index.ts';

/** "$1,234.56" using the business currency. Display follows the device; storage and CSV keep ".". */
export const money = (minor: number, currency: string): string => formatCurrency(minor, currency);

export const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
