/**
 * Money as integer minor units (cents). Typed text is parsed strictly into integers; no float ever touches
 * a stored value. Display follows the device separator; storage, CSV and reports keep ".".
 */
import { normalizeDecimalInput, type DecimalSep } from './decimalInput.ts';

/** 100,000,000.00 in minor units. */
export const MAX_MONEY_MINOR = 10_000_000_000;

const MONEY_RE = /^\d{1,3}(,\d{3})*(\.\d{1,2})?$|^\d+(\.\d{1,2})?$/;

/** Strict money parsing into integer minor units: no sign, at most 2 decimals. Empty text gives null. */
export function parseMoney(text: string, decimalSep: DecimalSep = '.'): number | null {
  const raw = normalizeDecimalInput(text, decimalSep).trim();
  if (!raw) return null;
  if (!MONEY_RE.test(raw)) throw new RangeError('Enter an amount like 125 or 1,250.00 (no negatives, at most 2 decimals)');
  const [whole, frac = ''] = raw.replace(/,/g, '').split('.') as [string, string?];
  const minor = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (!Number.isSafeInteger(minor) || minor > MAX_MONEY_MINOR) throw new RangeError('That amount is too large');
  return minor;
}

function group(whole: number): string {
  return whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Fixed-2-decimal text with thousands commas: 123456 becomes "1,234.56". */
export function formatMinor(minor: number): string {
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  return `${sign}${group(Math.floor(abs / 100))}.${String(abs % 100).padStart(2, '0')}`;
}

/** Same without thousands separators, for spreadsheets and edit fields. */
export function plainMinor(minor: number): string {
  const abs = Math.abs(minor);
  return `${minor < 0 ? '-' : ''}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/** Display text with the record's currency. Always 2 decimals so it matches the stored cents. */
export function formatCurrency(minor: number, currency: string, locale?: string): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(minor / 100);
  } catch {
    return `${currency} ${formatMinor(minor)}`;
  }
}
