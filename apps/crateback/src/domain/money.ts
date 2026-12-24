/**
 * Reference values are whole minor units in one currency chosen by the owner. They are never converted and never
 * charged; the app only multiplies them by a count.
 */
export type Currency = { readonly code: string; readonly name: string };

export const CURRENCIES: readonly Currency[] = [
  ['AED', 'UAE dirham'],
  ['AUD', 'Australian dollar'],
  ['BRL', 'Brazilian real'],
  ['CAD', 'Canadian dollar'],
  ['CHF', 'Swiss franc'],
  ['CLP', 'Chilean peso'],
  ['CNY', 'Chinese yuan'],
  ['COP', 'Colombian peso'],
  ['CZK', 'Czech koruna'],
  ['DKK', 'Danish krone'],
  ['EGP', 'Egyptian pound'],
  ['EUR', 'Euro'],
  ['GBP', 'British pound'],
  ['HKD', 'Hong Kong dollar'],
  ['HUF', 'Hungarian forint'],
  ['IDR', 'Indonesian rupiah'],
  ['ILS', 'Israeli shekel'],
  ['INR', 'Indian rupee'],
  ['JPY', 'Japanese yen'],
  ['KES', 'Kenyan shilling'],
  ['KRW', 'South Korean won'],
  ['KWD', 'Kuwaiti dinar'],
  ['MAD', 'Moroccan dirham'],
  ['MXN', 'Mexican peso'],
  ['MYR', 'Malaysian ringgit'],
  ['NGN', 'Nigerian naira'],
  ['NOK', 'Norwegian krone'],
  ['NZD', 'New Zealand dollar'],
  ['PEN', 'Peruvian sol'],
  ['PHP', 'Philippine peso'],
  ['PKR', 'Pakistani rupee'],
  ['PLN', 'Polish zloty'],
  ['RON', 'Romanian leu'],
  ['SAR', 'Saudi riyal'],
  ['SEK', 'Swedish krona'],
  ['SGD', 'Singapore dollar'],
  ['THB', 'Thai baht'],
  ['TRY', 'Turkish lira'],
  ['TWD', 'New Taiwan dollar'],
  ['UAH', 'Ukrainian hryvnia'],
  ['USD', 'US dollar'],
  ['VND', 'Vietnamese dong'],
  ['ZAR', 'South African rand'],
].map(([code = '', name = '']) => ({ code, name }));

const NO_CENTS: readonly string[] = ['CLP', 'JPY', 'KRW', 'VND'];
const THREE_PLACES: readonly string[] = ['KWD'];

export function decimalsOf(code: string): number {
  if (NO_CENTS.includes(code)) return 0;
  return THREE_PLACES.includes(code) ? 3 : 2;
}

export const MAX_MINOR = 1_000_000_000;

/**
 * Reads a typed amount into minor units. Empty is null (no value); anything that is not a plain amount, or that could
 * be read two ways, is undefined.
 */
export function readAmount(text: string, code: string): number | null | undefined {
  const typed = text.trim();
  if (typed === '') return null;
  const m = /^(\d{1,10})(?:[.,](\d{1,3}))?$/.exec(typed);
  if (!m) return undefined;
  const places = decimalsOf(code);
  const part = m[2] ?? '';
  // "1,000" may be a thousand. With three decimals only the point, which the app itself writes, is taken.
  if (part.length === 3 && typed.includes(',')) return undefined;
  if (part.length > places) return undefined;
  const minor = Number(m[1]) * 10 ** places + Number(part.padEnd(places, '0') || '0');
  return minor <= MAX_MINOR ? minor : undefined;
}

/** What a saved value looks like in its entry field: "4.50". */
export function amountText(minor: number | null, code: string): string {
  if (minor === null) return '';
  const places = decimalsOf(code);
  const digits = String(minor).padStart(places + 1, '0');
  return places === 0 ? digits : `${digits.slice(0, -places)}.${digits.slice(-places)}`;
}

/** An amount to read: "EUR 1,204.50". */
export function showAmount(minor: number, code: string): string {
  const [whole = '0', part] = amountText(minor, code).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${code} ${grouped}${part === undefined ? '' : `.${part}`}`.trim();
}

/** Keeps the figure the owner typed when the new currency has other decimals: 4.50 in EUR becomes 4.500 in KWD, 5 in JPY. */
export function sameFigure(minor: number, from: string, to: string): number {
  return Math.min(MAX_MINOR, Math.round(minor * 10 ** (decimalsOf(to) - decimalsOf(from))));
}
