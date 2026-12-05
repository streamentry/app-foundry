import { formatCurrency } from '../domain/index.ts';

/** "$1,234.56" or "-$100.00" using the project's currency. */
export const money = (minor: number, currency: string): string => formatCurrency(minor, currency);

/** Same as {@link money} with an explicit plus for additions, so a ledger column reads as plus and minus. */
export const signedMoney = (minor: number, currency: string): string => (minor > 0 ? `+${formatCurrency(minor, currency)}` : formatCurrency(minor, currency));
