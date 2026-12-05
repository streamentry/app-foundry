/**
 * Money as integer minor units (cents). No float ever touches a stored amount. Typed text is parsed
 * strictly: no sign, at most two decimals.
 */

import { normalizeDecimalInput, toEditText, type DecimalSep } from './decimalInput.ts';

/** 100,000,000.00 in minor units. */
export const MAX_MONEY_MINOR = 10_000_000_000;

const MONEY_RE = /^\d{1,3}(,\d{3})*(\.\d{1,2})?$|^\d+(\.\d{1,2})?$/;

/** Strict money parsing into integer minor units. Empty text gives null. */
export function parseMoney(text: string, decimalSep: DecimalSep = '.'): number | null {
  const raw = normalizeDecimalInput(text, decimalSep).trim();
  if (!raw) return null;
  if (!MONEY_RE.test(raw)) throw new RangeError('Enter an amount like 125 or 1,250.00 (no negatives, at most 2 decimals)');
  const [whole, frac = ''] = raw.replace(/,/g, '').split('.') as [string, string?];
  const minor = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (!Number.isSafeInteger(minor) || minor > MAX_MONEY_MINOR) throw new RangeError('That amount is too large');
  return minor;
}

/** Plain fixed-2-decimal text for CSV and reports: 123456 becomes "1234.56". */
export function plainMinor(minor: number): string {
  const abs = Math.abs(minor);
  return `${minor < 0 ? '-' : ''}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/** Edit-box text for a money TextInput: no grouping, device separator. 125000 gives "1250.00" or "1250,00". */
export function formatMinorForEdit(minor: number, decimalSep: DecimalSep = '.'): string {
  return toEditText(plainMinor(minor), decimalSep);
}

function group(whole: number): string {
  return whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Fixed-2-decimal text with "," grouping: 123456 becomes "1,234.56". */
export function formatMinor(minor: number): string {
  const abs = Math.abs(minor);
  return `${minor < 0 ? '-' : ''}${group(Math.floor(abs / 100))}.${String(abs % 100).padStart(2, '0')}`;
}

/** Display text with the binder currency. Always 2 decimals so it matches the stored cents. */
export function formatCurrency(minor: number, currency: string, locale?: string): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(minor / 100);
  } catch {
    return `${currency} ${formatMinor(minor)}`;
  }
}
