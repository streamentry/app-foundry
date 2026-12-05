/**
 * Money as integers. Amounts are minor units (cents) and tax rates are basis points. Multiplication goes through
 * BigInt so no float ever touches a stored value. Rounding is half-up on non-negative magnitudes.
 */
import { normalizeDecimalInput, toEditText, type DecimalSep } from './decimalInput.ts';

/** 100,000,000.00 in minor units. */
export const MAX_MONEY_MINOR = 10_000_000_000;
/** 100.00 percent. */
export const MAX_BPS = 10_000;

const MONEY_RE = /^\d{1,3}(,\d{3})*(\.\d{1,2})?$|^\d+(\.\d{1,2})?$/;
const RATE_RE = /^\d{1,3}(\.\d{1,2})?$/;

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

/** Plain fixed-2-decimal text with grouping: 123456 becomes "1,234.56". */
export function formatMinor(minor: number): string {
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  return `${sign}${group(Math.floor(abs / 100))}.${String(abs % 100).padStart(2, '0')}`;
}

/** Same as {@link formatMinor} without thousands separators, for spreadsheets and edit boxes. */
export function plainMinor(minor: number): string {
  const abs = Math.abs(minor);
  return `${minor < 0 ? '-' : ''}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/** Display text with the ledger currency. Always 2 decimals so it matches the stored cents. */
export function formatCurrency(minor: number, currency: string, locale?: string): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(minor / 100);
  } catch {
    return `${currency} ${formatMinor(minor)}`;
  }
}

/** Currency text where a negative figure uses the locale's accounting form (often brackets) when the device supports it. */
export function formatAccounting(minor: number, currency: string, locale?: string): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency', currency, currencySign: 'accounting', minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(minor / 100);
  } catch {
    return formatCurrency(minor, currency, locale);
  }
}

/** Screen-reader text: a negative figure is spoken as "minus", never left to a bracket or a colour. */
export function spokenMoney(minor: number, currency: string): string {
  return minor < 0 ? `minus ${formatCurrency(-minor, currency)}` : formatCurrency(minor, currency);
}

/** Basis points as percent text for editing: 2000 gives "20", 825 gives "8.25". Device separator for the decimal. */
export function formatRatePercent(bps: number, decimalSep: DecimalSep = '.'): string {
  const whole = Math.floor(bps / 100);
  const rest = bps % 100;
  if (rest === 0) return String(whole);
  return toEditText(`${whole}.${String(rest).padStart(2, '0').replace(/0$/, '')}`, decimalSep);
}

/** Percent with two decimals for display: 2000 gives "20.00 %". */
export function formatRateDisplay(bps: number, decimalSep: DecimalSep = '.'): string {
  return `${toEditText(`${Math.floor(bps / 100)}.${String(bps % 100).padStart(2, '0')}`, decimalSep)} %`;
}

/** Rate text such as "8.25" into basis points (825). Empty text is rejected: 0 % must be typed or chosen. */
export function parseRatePercent(text: string, decimalSep: DecimalSep = '.'): number {
  const raw = normalizeDecimalInput(text, decimalSep).trim();
  if (!RATE_RE.test(raw)) throw new RangeError('Enter a rate like 20 or 8.25 (percent)');
  const [whole, frac = ''] = raw.split('.') as [string, string?];
  const bps = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (bps > MAX_BPS) throw new RangeError('A tax rate cannot be more than 100 percent');
  return bps;
}

/** round-half-up(a * b / divisor) for non-negative integers, exact through BigInt. */
export function mulDivRoundHalfUp(a: number, b: number, divisor: number): number {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < 0) throw new RangeError('Amounts must be non-negative integers');
  if (!Number.isSafeInteger(divisor) || divisor < 1) throw new RangeError('Divisor must be a positive integer');
  const d = BigInt(divisor);
  return Number((BigInt(a) * BigInt(b) * 2n + d) / (2n * d));
}
