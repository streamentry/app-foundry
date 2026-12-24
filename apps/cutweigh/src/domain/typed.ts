import { divide, GRAMS, gramsOf } from './exact.ts';
import type { Money, Unit } from './types.ts';

/** Just under ten tonnes, and just under ten billion in cents. */
export const MOST_GRAMS = 9_999_999;
export const MOST_MONEY = 999_999_999_999;
/** Digits after the point: a gram, or a hundredth of a pound (4.5 g). */
export const PLACES: Readonly<Record<Unit, number>> = { kg: 3, lb: 2 };
const LONGEST_ENTRY = 9;

type Fraction = { readonly n: bigint; readonly d: bigint };

/** Null for an empty field, undefined for anything that is not a plain number with at most `places` decimals. */
function readNumber(text: string, places: number): Fraction | null | undefined {
  const typed = text.trim().replace(',', '.');
  if (typed === '') return null;
  const found = /^(\d{0,12})(?:\.(\d*))?$/.exec(typed);
  const whole = found?.[1] ?? '';
  const part = found?.[2] ?? '';
  if (!found || part.length > places || whole + part === '') return undefined;
  return { n: BigInt(whole + part), d: 10n ** BigInt(part.length) };
}

/** Whole grams from what somebody typed. Null when empty, undefined when it is no usable weight. */
export function readWeight(text: string, unit: Unit): number | null | undefined {
  const read = readNumber(text, PLACES[unit]);
  if (!read) return read;
  const grams = gramsOf(read.n, read.d, unit);
  return grams > 0 && grams <= MOST_GRAMS ? grams : undefined;
}

/** Minor units from what somebody typed. Zero is an amount. */
export function readMoney(text: string, { decimals }: Money): number | null | undefined {
  const read = readNumber(text, decimals);
  if (!read) return read;
  const minor = Number((read.n * 10n ** BigInt(decimals)) / read.d);
  return minor <= MOST_MONEY ? minor : undefined;
}

/** A whole number of 1/10^places written out: 4250 with three places is 4.250. */
function writeFixed(n: number, places: number): string {
  const digits = String(Math.abs(n)).padStart(places + 1, '0');
  const cut = digits.length - places;
  const text = places === 0 ? digits : `${digits.slice(0, cut)}.${digits.slice(cut)}`;
  return n < 0 ? `-${text}` : text;
}

/** The figure alone. The unit stands beside it on every page. */
export function writeWeight(grams: number, unit: Unit): string {
  const places = PLACES[unit];
  const { n, d } = GRAMS[unit];
  const size = divide(BigInt(Math.abs(grams)) * d * 10n ** BigInt(places), n);
  return writeFixed(grams < 0 ? -size : size, places);
}

export const withUnit = (grams: number, unit: Unit): string =>
  `${writeWeight(grams, unit)} ${unit}`;

/** Without the symbol, for fields and spreadsheets. */
export const writeAmount = (minor: number, { decimals }: Money): string =>
  writeFixed(minor, decimals);

export function writeMoney(minor: number, money: Money): string {
  const symbol = money.symbol.trim();
  // A word such as CHF needs room; a sign such as the pound does not.
  const gap = /[\p{L}\p{N}]$/u.test(symbol) ? ' ' : '';
  return `${minor < 0 ? '-' : ''}${symbol}${gap}${writeAmount(Math.abs(minor), money)}`;
}

/** Tenths of a percent, as 85.3%. */
export const writePercent = (tenths: number): string => `${writeFixed(tenths, 1)}%`;

/** One key on the number pad. `<` takes the last figure off. */
export function press(text: string, key: string, places: number): string {
  if (key === '<') return text.slice(0, -1);
  const point = text.indexOf('.');
  if (key === '.') {
    if (places === 0 || point >= 0) return text;
    return text === '' ? '0.' : `${text}.`;
  }
  if (text.length >= LONGEST_ENTRY || (point >= 0 && text.length - point > places)) return text;
  return text === '0' ? key : text + key;
}
