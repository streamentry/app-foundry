import type { LengthUnit, WeightUnit } from './types.ts';

export const G_PER_LB = 453.59237;
export const CM_PER_FT = 30.48;
/** Two tonnes: more than any table scale, so a slipped decimal point is caught. */
export const MAX_GRAMS = 2_000_000;
/** One kilometre of bed. */
export const MAX_CM = 100_000;
export const MIN_CM = 10;

/** What is in the crates: the scale minus the crates themselves. */
export const netGrams = (grossG: number, tareG: number, count: number): number =>
  Math.max(0, grossG - tareG * count);

const NUMBER = /^(\d+([.,]\d*)?|[.,]\d+)$/;
/**
 * "1,000" could be a thousand or one: a comma after a whole number above zero, followed by exactly three digits.
 * It is refused instead of guessed. "0,125" can only be a decimal.
 */
export const ambiguousNumber = (text: string): boolean => /^0*[1-9]\d*,\d{3}$/.test(text.trim());
export const AMBIGUOUS =
  'Is that a thousand or a decimal? Type it without the comma, or with a point.';
function typed(text: string): number | null {
  const t = text.trim();
  if (!NUMBER.test(t) || ambiguousNumber(t)) return null;
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** Grams for a weight typed in the unit, or null when it is not a number the scale could show. */
export function parseWeight(
  text: string,
  unit: WeightUnit,
  max: number = MAX_GRAMS * 10,
): number | null {
  const n = typed(text);
  if (n === null) return null;
  const grams = Math.round(unit === 'kg' ? n * 1000 : n * G_PER_LB);
  return grams <= max ? grams : null;
}

const trim = (hundredths: number, group: boolean): string => {
  const whole = Math.floor(hundredths / 100);
  const rest = hundredths % 100;
  const head = group ? whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') : String(whole);
  if (rest === 0) return head;
  return `${head}.${rest % 10 === 0 ? rest / 10 : String(rest).padStart(2, '0')}`;
};
const hundredths = (grams: number, unit: WeightUnit): number =>
  Math.round(unit === 'kg' ? grams / 10 : (grams / G_PER_LB) * 100);

/** The number alone, to at most two decimals, as it is typed: no grouping. */
export const weightText = (grams: number, unit: WeightUnit): string =>
  trim(hundredths(grams, unit), false);
/** For reading: "1,234.5 kg". */
export const formatWeight = (grams: number, unit: WeightUnit): string =>
  `${trim(hundredths(grams, unit), true)} ${unit}`;

/** Centimetres for a bed length typed in the unit, or null. */
export function parseLength(text: string, unit: LengthUnit): number | null {
  const n = typed(text);
  if (n === null) return null;
  const cm = Math.round(unit === 'm' ? n * 100 : n * CM_PER_FT);
  return cm >= MIN_CM && cm <= MAX_CM ? cm : null;
}
const lengthHundredths = (cm: number, unit: LengthUnit): number =>
  Math.round(unit === 'm' ? cm : (cm / CM_PER_FT) * 100);
/** To two decimals, so what is shown is what is typed back: 30.25 m stays 30.25 m. */
export const lengthText = (cm: number, unit: LengthUnit): string =>
  trim(lengthHundredths(cm, unit), false);

/**
 * The grams to save for a field that opened showing a stored weight. Untouched text keeps the stored grams
 * exactly: a weight recorded in kilograms and merely shown in pounds must not come back a gram off.
 */
export function keptWeight(
  text: string,
  unit: WeightUnit,
  stored: number | null,
  max?: number,
): number | null {
  if (stored !== null && text.trim() === weightText(stored, unit)) return stored;
  return parseWeight(text, unit, max);
}
/** The same for a bed length. */
export function keptLength(text: string, unit: LengthUnit, stored: number | null): number | null {
  if (stored !== null && text.trim() === lengthText(stored, unit)) return stored;
  return parseLength(text, unit);
}
export const formatLength = (cm: number, unit: LengthUnit): string =>
  `${lengthText(cm, unit)} ${unit}`;

/** Weight for each metre or foot of bed: "2 kg/m". */
export function formatPerLength(
  grams: number,
  cm: number,
  weight: WeightUnit,
  length: LengthUnit,
): string {
  const amount = weight === 'kg' ? grams / 1000 : grams / G_PER_LB;
  const span = length === 'm' ? cm / 100 : cm / CM_PER_FT;
  const per = span > 0 ? Math.round((amount / span) * 100) : 0;
  return `${trim(per, true)} ${weight}/${length}`;
}
