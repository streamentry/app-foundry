/**
 * Money and quantities as integers. Amounts are minor units (cents), quantities are hundredths, tax
 * rates are basis points. Multiplication is done with BigInt so no float ever touches a stored value.
 * Rounding is always half-up on non-negative magnitudes; credits are negated afterwards so a credit
 * mirrors the matching charge exactly.
 */

/** 100,000,000.00 in minor units. */
export const MAX_MONEY_MINOR = 10_000_000_000;
/** 999,999.99 units. */
export const MAX_QTY_HUNDREDTHS = 99_999_999;
/** 100.00 percent. */
export const MAX_BPS = 10_000;

import { normalizeDecimalInput, toEditText, type DecimalSep } from './decimalInput.ts';

const MONEY_RE = /^\d{1,3}(,\d{3})*(\.\d{1,2})?$|^\d+(\.\d{1,2})?$/;
const QTY_RE = /^\d{1,6}(\.\d{1,2})?$/;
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

/** Plain fixed-2-decimal text for editing and CSV: 123456 becomes "1,234.56". */
export function formatMinor(minor: number): string {
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  return `${sign}${group(Math.floor(abs / 100))}.${String(abs % 100).padStart(2, '0')}`;
}

/** Same as {@link formatMinor} without thousands separators, for spreadsheets. */
export function plainMinor(minor: number): string {
  const abs = Math.abs(minor);
  return `${minor < 0 ? '-' : ''}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/** Display text with the project's currency. Always 2 decimals so it matches the stored cents. */
export function formatCurrency(minor: number, currency: string, locale?: string): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(minor / 100);
  } catch {
    return `${currency} ${formatMinor(minor)}`;
  }
}

/** Strict quantity parsing into hundredths: "2" gives 200, "1.5" gives 150. Zero is rejected. */
export function parseQuantity(text: string, decimalSep: DecimalSep = '.'): number {
  const raw = normalizeDecimalInput(text, decimalSep).trim();
  if (!QTY_RE.test(raw)) throw new RangeError('Enter a quantity like 1, 2.5 or 0.25');
  const [whole, frac = ''] = raw.split('.') as [string, string?];
  const hundredths = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (hundredths < 1) throw new RangeError('Quantity must be more than zero');
  if (hundredths > MAX_QTY_HUNDREDTHS) throw new RangeError('That quantity is too large');
  return hundredths;
}

/** Shortest exact text: 200 gives "2", 150 gives "1.5", 25 gives "0.25". */
export function formatQuantity(hundredths: number, decimalSep: DecimalSep = '.'): string {
  const whole = Math.floor(hundredths / 100);
  const rest = hundredths % 100;
  if (rest === 0) return String(whole);
  return toEditText(`${whole}.${String(rest).padStart(2, '0').replace(/0$/, '')}`, decimalSep);
}

/** Tax rate text such as "8.25" into basis points (825). Empty text gives 0. */
export function parseRatePercent(text: string, decimalSep: DecimalSep = '.'): number {
  const raw = normalizeDecimalInput(text, decimalSep).trim();
  if (!raw) return 0;
  if (!RATE_RE.test(raw)) throw new RangeError('Enter a rate like 8 or 8.25 (percent)');
  const [whole, frac = ''] = raw.split('.') as [string, string?];
  const bps = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (bps > MAX_BPS) throw new RangeError('A tax rate cannot be more than 100 percent');
  return bps;
}

/** 825 gives "8.25", 800 gives "8", 0 gives "0". */
export function formatRatePercent(bps: number, decimalSep: DecimalSep = '.'): string {
  return formatQuantity(bps, decimalSep);
}

/** Edit-box text for a money TextInput: no grouping, device separator. 125000 gives "1250.00" or "1250,00". */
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

/** Line total in minor units: round-half-up(quantity in hundredths x unit price in cents / 100). */
export function lineTotalMinor(qtyHundredths: number, unitPriceMinor: number): number {
  return mulDivRoundHalfUp(qtyHundredths, unitPriceMinor, 100);
}

/** Tax in minor units: round-half-up(subtotal x rate in basis points / 10,000). */
export function taxMinor(subtotalMinor: number, bps: number): number {
  return mulDivRoundHalfUp(subtotalMinor, bps, 10_000);
}
