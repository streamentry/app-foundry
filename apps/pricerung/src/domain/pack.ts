import { UNITS, convert, type Dim, type UnitId } from './units.ts';
import type { Pack } from './types.ts';

export type PackError = 'empty' | 'format' | 'unit' | 'kind' | 'number' | 'fraction' | 'can' | 'separator';
export type PackResult = { readonly ok: true; readonly pack: Pack } | { readonly ok: false; readonly error: PackError };

/** What to tell the owner for each refusal: one short sentence with the fix. */
export const PACK_HELP: Readonly<Record<PackError, string>> = {
  empty: 'Type the pack as printed, like 6/5 lb.',
  format: 'Use a pack like 6/5 lb or 40 lb.',
  unit: 'Add a unit, like lb, kg, gal or ct.',
  kind: 'This item is measured another way.',
  number: 'Check the numbers in this pack.',
  fraction: 'Could be a fraction. Write 0.5, or 1 x 2.',
  separator: 'Write 1000 without a comma or point.',
  can: 'Can numbers vary. Use the net weight on the can.',
};

const ALIASES: Readonly<Record<string, UnitId | 'oz?'>> = {
  lb: 'lb', lbs: 'lb', '#': 'lb', pound: 'lb', pounds: 'lb', oz: 'oz?', ounce: 'oz?', ounces: 'oz?',
  kg: 'kg', kgs: 'kg', kilo: 'kg', kilos: 'kg', g: 'g', gr: 'g', gm: 'g', gram: 'g', grams: 'g',
  gal: 'gal', gals: 'gal', ga: 'gal', gallon: 'gal', gallons: 'gal', qt: 'qt', qts: 'qt', quart: 'qt', quarts: 'qt',
  pt: 'pt', pts: 'pt', pint: 'pt', pints: 'pt', floz: 'floz', l: 'l', lt: 'l', ltr: 'l', litre: 'l', liter: 'l', litres: 'l', liters: 'l',
  ml: 'ml', ct: 'each', cnt: 'each', count: 'each', ea: 'each', each: 'each', pc: 'each', pcs: 'each', pk: 'each',
  dz: 'dozen', doz: 'dozen', dozen: 'dozen',
};
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
/** "3/8" is how people write a fraction; "6/8" is not in lowest terms, so it can only be six packs of eight. */
const looksLikeFraction = (n: number, d: number): boolean => [2, 3, 4, 8, 16].includes(d) && n < d && gcd(n, d) === 1;
/** "1,250" and "1.000" are a thousand-odd to one reader and one-odd to another. */
export const hasTwoReadings = (s: string): boolean => /^[1-9]\d{0,2}(,\d{3})+$|^[1-9]\d{0,2}(\.000)+$/.test(s.trim());
const GROUPED = /^[1-9]\d{0,2}(\.\d{3})+$/;
/** For grams, millilitres and counts "1.250" is far more often 1250; in kilos, litres and pounds it is one and a quarter. */
const looksGrouped = (s: string, unit: UnitId): boolean => ['g', 'ml', 'each', 'dozen'].includes(unit) && (GROUPED.test(s) || GROUPED.test(String(toNumber(s))));
const MAX_COUNT = 10_000;
const MAX_SIZE = 1_000_000;
/** Largest need or serving, shared by the forms and the reader of saved data. MAX_SIZE gallons in millilitres still fits. */
export const MAX_AMOUNT = 10_000_000_000;
const MIN_SIZE = 0.0001;

/** Accepts a decimal point or a decimal comma. */
const toNumber = (raw: string): number => Number(raw.replace(',', '.'));

const fail = (error: PackError): PackResult => ({ ok: false, error });

/**
 * Reads a pack as invoices print it: "6/5 lb", "4x1gal", "40#", "15 dz", "4/6/12 oz".
 * Text with two common readings is refused instead of guessed: a wrong pack makes every later number wrong.
 */
export function parsePack(text: string, dim: Dim): PackResult {
  const s = text.trim().toLowerCase().replace(/fl\.?\s*oz/g, 'floz');
  if (!s) return fail('empty');
  if (/#\s*\d/.test(s)) return fail('can');
  const m = /^([\d.,]+(?:\s*[/x×*]\s*[\d.,]+)*)\s*([a-z]+|#)?\.?$/.exec(s);
  if (!m) return fail('format');
  const chain = m[1]!.replace(/\s+/g, '');
  const numbers = chain.split(/[/x×*]/);
  if (numbers.length > 3) return fail('format');
  // "1/2 gal" may be half a gallon or one 2-gallon pack; "9/1/2 gal" is nearly always nine half gallons.
  const tail = /(?:^|[/x×*])(\d+)\/(\d+)$/.exec(chain);
  if (tail && looksLikeFraction(Number(tail[1]), Number(tail[2]))) return fail('fraction');
  if (numbers.some(hasTwoReadings)) return fail('separator');

  const word = m[2];
  let unit: UnitId;
  if (!word) {
    if (dim !== 'count') return fail('unit');
    unit = 'each';
  } else {
    if (!Object.hasOwn(ALIASES, word)) return fail('unit');
    const alias = ALIASES[word]!;
    unit = alias === 'oz?' ? (dim === 'volume' ? 'floz' : 'oz') : alias;
  }
  if (UNITS[unit].dim !== dim) return fail('kind');
  if (numbers.some((x) => looksGrouped(x, unit))) return fail('separator');

  const values = numbers.map(toNumber);
  const size = values.at(-1)!;
  const outer = values.slice(0, -1);
  if (!values.every((v) => Number.isFinite(v) && v > 0) || !outer.every(Number.isInteger)) return fail('number');
  const count = outer.reduce((a, b) => a * b, 1);
  if (count > MAX_COUNT || size > MAX_SIZE || size < MIN_SIZE) return fail('number');
  return { ok: true, pack: { count, size, unit } };
}

/** Everything in the case, in `unit`. */
export const packTotal = (pack: Pack, unit: UnitId): number => convert(pack.count * pack.size, pack.unit, unit);

/** Up to three decimals, no trailing zeros. */
export const trimNumber = (n: number): string => String(Math.round(n * 1000) / 1000);

export function describePack(pack: Pack): string {
  const size = `${trimNumber(pack.size)} ${UNITS[pack.unit].label}`;
  return pack.count === 1 ? size : `${pack.count} × ${size}`;
}

/** The pack as form text, exact, so opening and saving a price changes nothing. */
export const packText = (pack: Pack): string => `${pack.count > 1 ? `${pack.count} x ` : ''}${pack.size} ${UNITS[pack.unit].label}`;

/** Why a typed amount is refused; null when it is fine or empty. */
export function amountError(text: string, unit: UnitId): 'separator' | 'number' | null {
  const s = text.trim();
  if (s === '' || parseAmount(s, unit) !== null) return null;
  return hasTwoReadings(s) || looksGrouped(s, unit) ? 'separator' : 'number';
}

/** A typed amount (need, serving size): null when empty, zero, not a number or with two readings in this unit. */
export function parseAmount(text: string, unit: UnitId): number | null {
  const s = text.trim();
  if (!/^\d*[.,]?\d+$/.test(s) || hasTwoReadings(s) || looksGrouped(s, unit)) return null;
  const n = toNumber(s);
  return Number.isFinite(n) && n > 0 && n <= MAX_AMOUNT ? n : null;
}

/** Puts a tapped unit on the end of a typed pack, replacing one that is already there. */
export const withUnit = (text: string, unit: UnitId): string => `${text.trim().replace(/\s*(?:[a-z][a-z .]*|#)$/i, '')} ${UNITS[unit].label}`.trimStart();
