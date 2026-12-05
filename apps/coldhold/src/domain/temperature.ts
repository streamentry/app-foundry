/**
 * Temperatures are stored as integer tenths of a degree Celsius. Fahrenheit exists only for display and entry,
 * converted with one explicit rule: round to the nearest tenth, halves away from zero. No floats are stored.
 */

export type TempScale = 'C' | 'F';
export const TEMP_SCALES = ['C', 'F'] as const;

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

/** Tenths of °C to tenths of °F: F = C × 9/5 + 32, so tenthsF = (tenthsC × 9 + 1600) / 5, rounded. */
export function cToF(tenthsC: number): number {
  assertTenths(tenthsC, 'Temperature');
  return roundDiv(tenthsC * 9 + 1600, 5);
}

/** Tenths of °F to tenths of °C: C = (F − 32) × 5/9, so tenthsC = (tenthsF − 320) × 5 / 9, rounded. */
export function fToC(tenthsF: number): number {
  assertTenths(tenthsF, 'Temperature');
  const c = roundDiv((tenthsF - 320) * 5, 9);
  return c === 0 ? 0 : c;
}

/** Stored tenths of °C to tenths in the scale the user reads. */
export function toScale(tenthsC: number, scale: TempScale): number {
  return scale === 'C' ? tenthsC : cToF(tenthsC);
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
export function spokenTemp(tenthsC: number, scale: TempScale, decimalSep: DecimalSep = '.'): string {
  const text = formatTenths(toScale(tenthsC, scale), decimalSep);
  const words = text.startsWith('-') ? `minus ${text.slice(1)}` : text;
  return `${words} degrees ${scale === 'C' ? 'Celsius' : 'Fahrenheit'}`;
}

const INPUT_RE = /^-?\d{1,3}(\.\d)?$/;

/**
 * Strict entry text such as "41", "41.5" or "-18.0" to tenths in the entry scale. Empty text gives null.
 * A single "," is accepted as the decimal point ("-18,5"), as typed in comma-decimal regions.
 */
export function parseDisplayTenths(text: string): number | null {
  const t = text.trim().replace(/^(-?\d{1,3}),(\d)$/, '$1.$2');
  if (t === '') return null;
  if (!INPUT_RE.test(t)) throw new RangeError('Enter a temperature like 38.5 or -18.0');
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
  if (stored < MIN_TENTHS_C || stored > MAX_TENTHS_C) {
    throw new RangeError('That temperature is outside the range -60 °C to 300 °C (-76 °F to 572 °F)');
  }
  return stored;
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
