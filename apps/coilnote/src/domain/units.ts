/**
 * CoilNote units: every stored temperature is an integer number of tenths of a degree Fahrenheit, and every
 * stored temperature difference is an integer number of tenths of a Fahrenheit degree. Celsius exists only at
 * the edges (typing and display) and every conversion rounds half away from zero, in integers, in one place.
 */

export type TempUnit = 'F' | 'C';
export const TEMP_UNITS = ['F', 'C'] as const;
export const UNIT_LABEL: Readonly<Record<TempUnit, string>> = { F: '°F', C: '°C' };

/** −60.0 °F to 300.0 °F, as stored tenths. */
export const MIN_TEMP_TENTHS_F = -600;
export const MAX_TEMP_TENTHS_F = 3000;
/** Largest target or range value, in tenths of a Fahrenheit degree (150.0). */
export const MAX_DELTA_TENTHS = 1500;
/** Largest tolerance, in tenths of a Fahrenheit degree (50.0). */
export const MAX_TOLERANCE_TENTHS = 500;

export function isTempUnit(value: unknown): value is TempUnit {
  return value === 'F' || value === 'C';
}

/** Integer division n / d (d > 0), rounded half away from zero. */
export function divRound(n: number, d: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(d) || d <= 0) throw new RangeError('divRound needs integers');
  return n >= 0 ? Math.floor((2 * n + d) / (2 * d)) : -Math.floor((-2 * n + d) / (2 * d));
}

/** Celsius tenths to stored Fahrenheit tenths: F = C × 9/5 + 32. */
export function cToF10(c10: number): number {
  return divRound(c10 * 9, 5) + 320;
}

/** Stored Fahrenheit tenths to Celsius tenths: C = (F − 32) × 5/9. */
export function fToC10(f10: number): number {
  return divRound((f10 - 320) * 5, 9);
}

/** A temperature difference in Celsius tenths to Fahrenheit tenths: × 9/5. */
export function deltaCToF10(c10: number): number {
  return divRound(c10 * 9, 5);
}

/** A temperature difference in Fahrenheit tenths to Celsius tenths: × 5/9. */
export function deltaFToC10(f10: number): number {
  return divRound(f10 * 5, 9);
}

/** Stored absolute temperature to tenths in the display unit. */
export function toDisplayTemp(f10: number, unit: TempUnit): number {
  return unit === 'F' ? f10 : fToC10(f10);
}

/** Stored temperature difference to tenths in the display unit. */
export function toDisplayDelta(f10: number, unit: TempUnit): number {
  return unit === 'F' ? f10 : deltaFToC10(f10);
}

/** Exact text for editing and files: 415 → "41.5", -20 → "-2.0". ASCII minus only. */
export function formatTenths(tenths: number): string {
  if (!Number.isInteger(tenths)) throw new RangeError('Tenths must be an integer');
  const abs = Math.abs(tenths);
  return `${tenths < 0 ? '-' : ''}${Math.floor(abs / 10)}.${abs % 10}`;
}

/** Text for the screen: a true minus sign so negative readouts are unmistakable. */
export function displayTenths(tenths: number): string {
  return formatTenths(tenths).replace('-', '−');
}

/** Spoken form: "minus 2.0". */
export function spokenTenths(tenths: number): string {
  return formatTenths(tenths).replace('-', 'minus ');
}

/** Wraps negatives in parentheses for a substituted formula: 52.0 − (−3.0). */
export function wrapNegative(tenths: number): string {
  return tenths < 0 ? `(${displayTenths(tenths)})` : displayTenths(tenths);
}

const NUMBER_RE = /^(-)?(\d{1,4})(?:[.,](\d?))?$/;

/**
 * Strict number entry in tenths. Accepts "41", "41.5", "41,5", "-3.2" and the typographic minus; at most one
 * decimal. Anything else (exponents, thousands separators, more decimals, words) throws and is never coerced.
 * Returns null for an empty field so optional fields can stay blank.
 */
export function parseTenths(text: string): number | null {
  const raw = text.trim().replace('−', '-');
  if (!raw) return null;
  const m = NUMBER_RE.exec(raw);
  if (!m) throw new RangeError('Enter a number like 41.5, with at most one decimal');
  const magnitude = Number(m[2]) * 10 + Number(m[3] || 0);
  return (m[1] ? -magnitude : magnitude) + 0;
}

/** A typed temperature in the display unit, returned as stored Fahrenheit tenths (or null when blank). */
export function parseTemp(text: string, unit: TempUnit): number | null {
  const typed = parseTenths(text);
  if (typed === null) return null;
  const f10 = unit === 'F' ? typed : cToF10(typed);
  if (f10 < MIN_TEMP_TENTHS_F || f10 > MAX_TEMP_TENTHS_F) {
    const lo = displayTenths(toDisplayTemp(MIN_TEMP_TENTHS_F, unit));
    const hi = displayTenths(toDisplayTemp(MAX_TEMP_TENTHS_F, unit));
    throw new RangeError(`Enter a temperature from ${lo} to ${hi} ${UNIT_LABEL[unit]}`);
  }
  return f10;
}

/** A typed temperature difference in the display unit, returned as stored Fahrenheit tenths. */
export function parseDelta(text: string, unit: TempUnit, min = -MAX_DELTA_TENTHS, max = MAX_DELTA_TENTHS): number | null {
  const typed = parseTenths(text);
  if (typed === null) return null;
  const f10 = unit === 'F' ? typed : deltaCToF10(typed);
  if (f10 < min || f10 > max) {
    const lo = displayTenths(toDisplayDelta(min, unit));
    const hi = displayTenths(toDisplayDelta(max, unit));
    throw new RangeError(`Enter a value from ${lo} to ${hi} ${UNIT_LABEL[unit]}`);
  }
  return f10;
}
