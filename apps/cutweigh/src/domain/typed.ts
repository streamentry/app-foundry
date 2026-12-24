import type { Money, Unit } from './types.ts';

/** Just under ten tonnes, or 100,000 lb; and just under ten billion in cents. */
export const MOST_WEIGHT = 9_999_999;
export const MOST_MONEY = 999_999_999_999;
/** Digits after the point. The last of them is the step a weight is counted in (`STEPS` in exact.ts). */
export const PLACES: Readonly<Record<Unit, number>> = { kg: 3, lb: 2 };
const LONGEST_ENTRY = 9;

/** Where the digits of other scripts begin: Arabic-Indic, Persian, Devanagari, Bengali, Thai, full width. */
const ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xe50, 0xff10];
const plain = (text: string): string =>
  text.trim().replace(/\P{ASCII}/gu, (c) => {
    const code = c.charCodeAt(0);
    const zero = ZEROS.find((z) => code >= z && code <= z + 9);
    if (zero !== undefined) return String(code - zero);
    // The Arabic decimal separator.
    return c === '\u066b' ? '.' : c;
  });

/**
 * A number with at most `places` decimals as a whole number of its smallest step. Null for an empty field, undefined for
 * anything else. Nothing is rounded.
 */
function readSteps(text: string, places: number): number | null | undefined {
  const typed = plain(text).replace(',', '.');
  if (typed === '') return null;
  const found = /^(\d{0,12})(?:\.(\d*))?$/.exec(typed);
  const whole = found?.[1] ?? '';
  const part = found?.[2] ?? '';
  if (!found || part.length > places || whole + part === '') return undefined;
  return Number(whole + part.padEnd(places, '0'));
}

/** Steps of the unit from what somebody typed. Null when empty, undefined when it is no usable weight. */
export function readWeight(text: string, unit: Unit): number | null | undefined {
  const steps = readSteps(text, PLACES[unit]);
  if (typeof steps !== 'number') return steps;
  return steps > 0 && steps <= MOST_WEIGHT ? steps : undefined;
}

/** Minor units from what somebody typed. Zero is an amount. */
export function readMoney(text: string, { decimals }: Money): number | null | undefined {
  const minor = readSteps(text, decimals);
  if (typeof minor !== 'number') return minor;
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
export const writeWeight = (weight: number, unit: Unit): string => writeFixed(weight, PLACES[unit]);

export const withUnit = (weight: number, unit: Unit): string =>
  `${writeWeight(weight, unit)} ${unit}`;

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
