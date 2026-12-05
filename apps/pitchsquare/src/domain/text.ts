import { normalizeDecimalInput, withDecimalSep, type DecimalSep } from './decimalInput.ts';

/** Text cleaning and strict decimal parsing shared by the domain modules. */

export function cleanText(value: string, max: number, label: string, required = false): string {
  // eslint-disable-next-line no-control-regex -- strip invisible control characters from user text
  const trimmed = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (required && !trimmed) throw new RangeError(`${label} is required`);
  if (trimmed.length > max) throw new RangeError(`${label} must be ${max} characters or fewer`);
  return trimmed;
}

/** Half-up integer division for non-negative integers. */
export function roundDiv(numerator: number, denominator: number): number {
  return Math.floor((2 * numerator + denominator) / (2 * denominator));
}

/** Ceiling integer division for non-negative integers. */
export function ceilDiv(numerator: number, denominator: number): number {
  return Math.floor((numerator + denominator - 1) / denominator);
}

/**
 * Parses a plain decimal such as "12", "12.5" or "1,250.25" into an integer scaled by 10^decimals.
 * Rejects negatives, exponents, more fraction digits than allowed and anything else. Empty text gives null.
 */
export function parseScaled(text: string, decimals: number, label: string, decimalSep: DecimalSep = '.'): number | null {
  const raw = normalizeDecimalInput(text, decimalSep).trim();
  if (!raw) return null;
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$/.test(raw)) throw new RangeError(`${label}: enter a number such as 12 or 12.5`);
  const [whole, frac = ''] = raw.replace(/,/g, '').split('.') as [string, string?];
  if (frac.length > decimals) {
    throw new RangeError(decimals === 0 ? `${label}: whole numbers only` : `${label}: at most ${decimals} decimal place${decimals === 1 ? '' : 's'}`);
  }
  const value = Number(whole) * 10 ** decimals + Number(frac.padEnd(decimals, '0') || '0');
  if (!Number.isSafeInteger(value)) throw new RangeError(`${label}: that number is too large`);
  return value;
}

/** Plain decimal text for an integer scaled by 10^decimals, with no digit grouping (safe to edit and re-parse). */
export function plainScaled(value: number, decimals: number, decimalSep: DecimalSep = '.'): string {
  if (decimals === 0) return String(value);
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  const factor = 10 ** decimals;
  return withDecimalSep(`${sign}${Math.floor(abs / factor)}.${String(abs % factor).padStart(decimals, '0')}`, decimalSep);
}

/** Locale-grouped text with a fixed number of decimals for an integer scaled by 10^decimals. */
export function groupedScaled(value: number, decimals: number, locale?: string): string {
  return new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    .format(value / 10 ** decimals);
}
