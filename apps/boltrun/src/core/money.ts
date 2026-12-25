/** Prices are whole numbers of the smallest coin, with the number of decimals each currency has. */
export const CURRENCIES = {
  USD: 2,
  EUR: 2,
  GBP: 2,
  CAD: 2,
  AUD: 2,
  NZD: 2,
  CHF: 2,
  SEK: 2,
  NOK: 2,
  DKK: 2,
  PLN: 2,
  JPY: 0,
} as const;
export type Currency = keyof typeof CURRENCIES;
export const CURRENCY_CODES = Object.keys(CURRENCIES) as readonly Currency[];
export const MOST_MINOR = 9_999_999;

export const isCurrency = (v: unknown): v is Currency =>
  typeof v === 'string' && Object.hasOwn(CURRENCIES, v);

/** "48.50" or "48,5". Null for anything that could be read in two ways or has more decimals than the currency. */
export function readPrice(text: string, currency: Currency): number | null {
  const places = CURRENCIES[currency];
  const found = /^(\d{1,7})(?:[.,](\d+))?$/.exec(text.trim());
  const cents = found?.[2] ?? '';
  if (!found || cents.length > places) return null;
  const minor = Number(`${found[1]}${cents.padEnd(places, '0')}`);
  return minor <= MOST_MINOR ? minor : null;
}
/** The same price as somebody would type it again. */
export const typedPrice = (minor: number, currency: Currency): string =>
  (minor / 10 ** CURRENCIES[currency]).toFixed(CURRENCIES[currency]);
export const writeMoney = (minor: number, currency: Currency, locale?: string): string =>
  new Intl.NumberFormat(locale, { style: 'currency', currency }).format(
    minor / 10 ** CURRENCIES[currency],
  );
