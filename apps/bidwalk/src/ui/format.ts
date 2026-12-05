import { formatCurrency } from '../domain/index.ts';

/** "$1,234.56" using the bid's currency and the device's number format. */
export const money = (minor: number, currency: string): string => formatCurrency(minor, currency);
