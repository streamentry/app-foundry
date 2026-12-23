/** Largest case price, shared by the form and the reader of saved data so nothing typed can become unreadable. */
export const MAX_PRICE_MINOR = 10_000_000_000;

export interface Currency { readonly code: string; readonly symbol: string; readonly decimals: 0 | 2; readonly after?: boolean }

export const CURRENCIES: readonly Currency[] = [
  { code: 'USD', symbol: '$', decimals: 2 }, { code: 'EUR', symbol: '€', decimals: 2 }, { code: 'GBP', symbol: '£', decimals: 2 },
  { code: 'CAD', symbol: 'CA$', decimals: 2 }, { code: 'AUD', symbol: 'A$', decimals: 2 }, { code: 'NZD', symbol: 'NZ$', decimals: 2 },
  { code: 'INR', symbol: '₹', decimals: 2 }, { code: 'JPY', symbol: '¥', decimals: 0 }, { code: 'VND', symbol: '₫', decimals: 0, after: true },
];

export const currencyOf = (code: string): Currency => CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0]!;

/**
 * Reads a typed price into whole minor units. Null when it is empty, zero, too precise or has two readings:
 * with cents, "1,234" is a thousand but "1.234" could be either, so it is refused.
 */
export function parsePrice(text: string, decimals: 0 | 2): number | null {
  const s = text.trim().replace(/^[$€£¥₹₫]\s*|\s*[$€£¥₹₫]$/g, '');
  let whole: string;
  let part = '';
  const split = /^([1-9]\d{0,2}(?:,\d{3})+)\.(\d{1,2})$|^([1-9]\d{0,2}(?:\.\d{3})+),(\d{1,2})$|^(\d*)[.,](\d{1,2})$/.exec(s);
  if (split) {
    if (decimals === 0) return null;
    whole = split[1] ?? split[3] ?? split[5] ?? '';
    part = split[2] ?? split[4] ?? split[6] ?? '';
  } else if (/^\d+$|^[1-9]\d{0,2}(,\d{3})+$|^[1-9]\d{0,2}(\.\d{3}){2,}$/.test(s) || (decimals === 0 && /^[1-9]\d{0,2}\.\d{3}$/.test(s))) {
    whole = s;
  } else return null;
  const minor = Number(whole.replace(/[.,]/g, '') || '0') * 10 ** decimals + Number(part.padEnd(decimals, '0') || '0');
  return Number.isSafeInteger(minor) && minor > 0 && minor <= MAX_PRICE_MINOR ? minor : null;
}

const group = (digits: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export function formatMinor(minor: number, decimals: 0 | 2): string {
  const [whole, part] = (Math.round(minor) / 10 ** decimals).toFixed(decimals).split('.');
  return part === undefined ? group(whole!) : `${group(whole!)}.${part}`;
}

/** Cost per unit keeps three significant digits below 1 and four above, so $0.000661 and $0.000741 a gram do not look equal. */
export function formatUnit(minor: number, decimals: 0 | 2): string {
  const value = minor / 10 ** decimals;
  const places = Math.min(8, Math.max(0, (value >= 1 ? 3 : 2) - Math.floor(Math.log10(value))));
  const [whole, part = ''] = value.toFixed(Math.max(places, decimals)).split('.');
  const kept = part.replace(/0+$/, '').padEnd(decimals, '0');
  return kept ? `${group(whole!)}.${kept}` : group(whole!);
}

/** Cost per unit for a spreadsheet: six significant digits, no grouping marks. */
export function plainUnit(minor: number, decimals: 0 | 2): string {
  const value = minor / 10 ** decimals;
  const places = Math.min(15, Math.max(decimals, 5 - Math.floor(Math.log10(value))));
  const [whole, part = ''] = value.toFixed(places).split('.');
  const kept = part.replace(/0+$/, '').padEnd(decimals, '0');
  return kept ? `${whole}.${kept}` : whole!;
}

const withSymbol = (c: Currency, text: string): string => (c.after ? `${text} ${c.symbol}` : `${c.symbol}${text}`);
export const money = (c: Currency, minor: number): string => withSymbol(c, formatMinor(minor, c.decimals));
export const unitMoney = (c: Currency, minor: number): string => withSymbol(c, formatUnit(minor, c.decimals));
