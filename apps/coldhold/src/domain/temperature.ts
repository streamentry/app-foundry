/**
 * Temperatures are stored in tenths of a degree Celsius. What is typed in °C is a whole number of tenths. A tenth of a
 * degree Fahrenheit is finer than that, so what is typed in °F keeps one more decimal (40 °F is 44.4): it is shown
 * again exactly as typed, and 0.1 °F outside a limit is outside. Conversions work in whole hundredths and round once,
 * halves away from zero.
 */

import { tEn, UserError, type TFn } from './messages.ts';

export type TempScale = 'C' | 'F';
export const TEMP_SCALES = ['C', 'F'] as const;

/** Regions that read temperatures in °F by default; everyone else starts in °C. The owner can switch in Settings. */
const FAHRENHEIT_REGIONS: ReadonlySet<string> = new Set(['US', 'LR', 'BS', 'BZ', 'KY', 'PW']);
export const scaleForRegion = (region: string | null): TempScale => (region !== null && FAHRENHEIT_REGIONS.has(region) ? 'F' : 'C');

/** Plausible thermometer range, in tenths of a degree Celsius (-60.0 to 300.0). */
export const MIN_TENTHS_C = -600;
export const MAX_TENTHS_C = 3000;

/** Integer division rounded to the nearest whole number, halves away from zero. `d` must be positive. */
export function roundDiv(n: number, d: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(d) || d <= 0) throw new RangeError('roundDiv needs integers and a positive divisor');
  const q = Math.floor((Math.abs(n) * 2 + d) / (2 * d));
  return n < 0 ? -q : q;
}

function assertTenths(value: number, label: string): void {
  if (!Number.isInteger(value)) throw new RangeError(`${label} must be a whole number of tenths`);
}

/** Whether a value is a stored temperature: tenths of °C with one decimal at most, inside the thermometer range. */
export function isStoredTemp(tenthsC: number): boolean {
  return tenthsC >= MIN_TENTHS_C && tenthsC <= MAX_TENTHS_C && Math.round(tenthsC * 10) / 10 === tenthsC;
}

function hundredths(tenthsC: number): number {
  const value = Math.round(tenthsC * 10);
  if (value / 10 !== tenthsC) throw new RangeError('Temperature must be a whole number of hundredths');
  return value;
}

/** Never -0, which would print as "0" but fail an equality check. */
const plain = (n: number): number => (n === 0 ? 0 : n);

/** Stored tenths of °C to tenths of °F: F = C × 9/5 + 32, in hundredths of °C (h × 9 + 16000) / 50, rounded. */
export function cToF(tenthsC: number): number {
  return plain(roundDiv(hundredths(tenthsC) * 9 + 16_000, 50));
}

/** Tenths of °F to stored tenths of °C with one decimal: C = (F − 32) × 5/9, rounded to a hundredth of a degree. */
export function fToC(tenthsF: number): number {
  assertTenths(tenthsF, 'Temperature');
  return plain(roundDiv((tenthsF - 320) * 50, 9) / 10);
}

/** Stored tenths of °C to whole tenths in the scale the user reads. */
export function toScale(tenthsC: number, scale: TempScale): number {
  return scale === 'C' ? plain(roundDiv(hundredths(tenthsC), 10)) : cToF(tenthsC);
}

/** Mean of stored temperatures, as a stored temperature. */
export function meanTenths(tenths: readonly number[]): number {
  return plain(roundDiv(tenths.reduce((sum, v) => sum + hundredths(v), 0), tenths.length) / 10);
}

/**
 * Version 1.0.0 stored limits typed in °F as whole tenths of °C, so 40 °F became 4.4 °C and read "39.9°F". Where a whole
 * °F explains the stored value, this returns that °F exactly; every other limit stays as it is.
 */
export function exactLimit(tenthsC: number | null, scale: TempScale): number | null {
  if (tenthsC === null || scale === 'C' || !Number.isInteger(tenthsC)) return tenthsC;
  const exact = fToC(roundDiv(cToF(tenthsC), 10) * 10);
  return roundDiv(hundredths(exact), 10) === tenthsC ? exact : tenthsC;
}

const isWholeC = (tenthsC: number): boolean => tenthsC % 10 === 0;
const isWholeF = (tenthsC: number): boolean => roundDiv(hundredths(fToC(roundDiv(cToF(tenthsC), 10) * 10)), 10) === tenthsC;

/**
 * The scale the limits of a 1.0.0 backup were typed in, which the file does not say. Limits are nearly always whole
 * degrees, so whichever scale explains more of them wins; the device's scale decides a tie.
 */
export function backupScale(limits: readonly number[], device: TempScale): TempScale {
  const [c, f] = [limits.filter(isWholeC).length, limits.filter(isWholeF).length];
  if (c === f) return device;
  return f > c ? 'F' : 'C';
}

/** A difference between two stored temperatures in whole tenths of the reader's scale; it has no 32 degree offset. */
export function differenceIn(tenthsC: number, scale: TempScale): number {
  return plain(Math.round(scale === 'F' ? (tenthsC * 9) / 5 : tenthsC));
}

/** Tenths in the user's scale back to stored tenths of °C. */
export function fromScale(tenths: number, scale: TempScale): number {
  return scale === 'C' ? tenths : fToC(tenths);
}

export type DecimalSep = '.' | ',';

/**
 * The device's decimal separator. Hermes on iOS lacks Intl.NumberFormat#formatToParts, so this formats 1.5
 * and looks for a comma, falling back to "." when Intl is unavailable.
 */
export function deviceDecimalSeparator(): DecimalSep {
  try {
    return new Intl.NumberFormat(undefined, { useGrouping: false }).format(1.5).includes(',') ? ',' : '.';
  } catch {
    return '.';
  }
}

/**
 * Formats integer tenths with exactly one decimal and no float arithmetic: -185 gives "-18.5", or "-18,5"
 * with a comma separator. Stored data, CSV and shared reports keep the default ".".
 */
export function formatTenths(tenths: number, decimalSep: DecimalSep = '.'): string {
  assertTenths(tenths, 'Temperature');
  const abs = Math.abs(tenths);
  const sign = tenths < 0 ? '-' : '';
  return `${sign}${Math.trunc(abs / 10)}${decimalSep}${abs % 10}`;
}

/** "41.0°F" for the given stored value in the chosen scale. */
export function formatTemp(tenthsC: number, scale: TempScale, decimalSep: DecimalSep = '.'): string {
  return `${formatTenths(toScale(tenthsC, scale), decimalSep)}°${scale}`;
}

/** Spoken form for screen readers: "41.0 degrees Fahrenheit", negatives read as "minus". */
export function spokenTemp(tenthsC: number, scale: TempScale, decimalSep: DecimalSep = '.', t: TFn = tEn): string {
  return inWords(formatTenths(toScale(tenthsC, scale), decimalSep), scale, t);
}

/** Spoken form of keypad entry text, as far as it was typed: a sign alone is "minus degrees Celsius". Null when empty. */
export function spokenEntry(text: string, scale: TempScale, decimalSep: DecimalSep = '.', t: TFn = tEn): string | null {
  return text ? inWords(displayEntry(text, decimalSep), scale, t).replace(/\s+/g, ' ').trim() : null;
}

function inWords(text: string, scale: TempScale, t: TFn): string {
  const negative = text.startsWith('-');
  const value = negative ? text.slice(1) : text;
  if (scale === 'C') return t(negative ? 'spoken.cNeg' : 'spoken.c', { value });
  return t(negative ? 'spoken.fNeg' : 'spoken.f', { value });
}

const INPUT_RE = /^-?\d{1,3}(\.\d)?$/;

/**
 * Strict entry text such as "41", "41.5" or "-18.0" to tenths in the entry scale. Empty text gives null.
 * A single "," is accepted as the decimal point ("-18,5"), as typed in comma-decimal regions.
 */
export function parseDisplayTenths(text: string): number | null {
  const t = text.trim().replace(/^(-?\d{1,3}),(\d)$/, '$1.$2');
  if (t === '') return null;
  if (!INPUT_RE.test(t)) throw new UserError('err.tempFormat');
  const negative = t.startsWith('-');
  const [whole = '0', frac = '0'] = (negative ? t.slice(1) : t).split('.');
  const value = Number(whole) * 10 + Number(frac);
  return negative && value !== 0 ? -value : value;
}

/** Entry text in the user's scale to stored tenths of °C, validated against the thermometer range. */
export function parseTempInput(text: string, scale: TempScale): number | null {
  const display = parseDisplayTenths(text);
  if (display === null) return null;
  const stored = fromScale(display, scale);
  if (!isStoredTemp(stored)) throw new UserError('err.tempRange');
  return stored;
}

/**
 * The limit a form saves. A limit that still reads as it was shown was not edited, so it stays exactly what it was:
 * 40 °F looks like 4.4 °C, and reading that text back would move the limit.
 */
export function editedLimit(stored: number | null, text: string, scale: TempScale): number | null {
  if (stored !== null && parseDisplayTenths(text) === toScale(stored, scale)) return stored;
  return parseTempInput(text, scale);
}

/** The temperature typed on the keypad so far, or null while it is not one. "5." is still 5. */
export function parseEntry(text: string, scale: TempScale): number | null {
  try {
    return parseTempInput(text.replace(/\.$/, ''), scale);
  } catch {
    return null;
  }
}

/** Keypad entry text (always "." internally) shown with the device separator. */
export function displayEntry(text: string, decimalSep: DecimalSep = '.'): string {
  return decimalSep === '.' ? text : text.replace('.', decimalSep);
}

export type KeypadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'sign' | 'back';

/** Pure keypad reducer so the on-screen keypad and its limits can be unit tested. */
export function keypadPress(text: string, key: KeypadKey): string {
  const negative = text.startsWith('-');
  const body = negative ? text.slice(1) : text;
  const withSign = (b: string): string => (negative ? `-${b}` : b);
  if (key === 'sign') return negative ? body : text === '' ? '-' : `-${text}`;
  if (key === 'back') return text.length <= 1 || text === '-' ? '' : text.slice(0, -1);
  if (key === '.') {
    if (body.includes('.')) return text;
    return withSign(body === '' ? '0.' : `${body}.`);
  }
  const [whole = '', frac] = body.split('.');
  if (frac !== undefined) return frac.length >= 1 ? text : withSign(`${whole}.${key}`);
  if (whole === '0') return withSign(key);
  return whole.length >= 3 ? text : withSign(`${whole}${key}`);
}
