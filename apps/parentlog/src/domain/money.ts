/**
 * Money as integers. Amounts are minor units (cents); the other parent's share is in basis points.
 * Multiplication uses BigInt so no float touches a stored value. Rounding is half-up, once per expense.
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

/** Fixed-2-decimal text with thousands separators: 123456 becomes "1,234.56". */
export function formatMinor(minor: number): string {
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  return `${sign}${group(Math.floor(abs / 100))}.${String(abs % 100).padStart(2, '0')}`;
}

/** Same without thousands separators, for spreadsheets and stored change text. */
export function plainMinor(minor: number): string {
  const abs = Math.abs(minor);
  return `${minor < 0 ? '-' : ''}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/** Display text with a currency. Always 2 decimals so it matches the stored cents. */
export function formatCurrency(minor: number, currency: string, locale?: string): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(minor / 100);
  } catch {
    return `${currency} ${formatMinor(minor)}`;
  }
}

/** A percent such as "62.5" into basis points (6250). Empty text gives null. */
export function parsePercent(text: string, decimalSep: DecimalSep = '.'): number | null {
  const raw = normalizeDecimalInput(text, decimalSep).trim();
  if (!raw) return null;
  if (!RATE_RE.test(raw)) throw new RangeError('Enter a percent like 50 or 62.5');
  const [whole, frac = ''] = raw.split('.') as [string, string?];
  const bps = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (bps > MAX_BPS) throw new RangeError('A share cannot be more than 100 percent');
  return bps;
}

/** 6250 gives "62.5", 5000 gives "50", 0 gives "0". */
export function formatPercent(bps: number, decimalSep: DecimalSep = '.'): string {
  const whole = Math.floor(bps / 100);
  const rest = bps % 100;
  if (rest === 0) return String(whole);
  return toEditText(`${whole}.${String(rest).padStart(2, '0').replace(/0$/, '')}`, decimalSep);
}

/** Edit-box text for a money field: no grouping, device separator. 125000 gives "1250.00" or "1250,00". */
export function formatMinorForEdit(minor: number, decimalSep: DecimalSep = '.'): string {
  return toEditText(plainMinor(minor), decimalSep);
}

/** round-half-up(a * b / divisor) for non-negative integers, exact through BigInt. */
export function mulDivRoundHalfUp(a: number, b: number, divisor: number): number {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < 0) throw new RangeError('Amounts must be non-negative integers');
  if (!Number.isSafeInteger(divisor) || divisor < 1) throw new RangeError('Divisor must be a positive integer');
  const d = BigInt(divisor);
  return Number((BigInt(a) * BigInt(b) * 2n + d) / (2n * d));
}
