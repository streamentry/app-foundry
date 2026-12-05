/**
 * Money, quantities and time as integers. Amounts are minor units (cents), quantities are hundredths, rates are
 * basis points and labor is whole minutes. Multiplication uses BigInt so no float touches a stored value.
 * Rounding is half-up and applied once per estimate line.
 */
import { normalizeDecimalInput, toEditText, type DecimalSep } from './decimalInput.ts';

/** 100,000,000.00 in minor units. */
export const MAX_MONEY_MINOR = 10_000_000_000;
/** 999,999.99 units. */
export const MAX_QTY_HUNDREDTHS = 99_999_999;
/** 100.00 percent. */
export const MAX_BPS = 10_000;
/** 500.00 percent parts markup. */
export const MAX_MARKUP_BPS = 50_000;
/** 999 hours 59 minutes on one line. */
export const MAX_MINUTES = 999 * 60 + 59;

const MONEY_RE = /^\d{1,3}(,\d{3})*(\.\d{1,2})?$|^\d+(\.\d{1,2})?$/;
const QTY_RE = /^\d{1,6}(\.\d{1,2})?$/;
const RATE_RE = /^\d{1,3}(\.\d{1,2})?$/;
const MINUTES_RE = /^(\d{1,3})(?::([0-5]\d))?$/;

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

/** Plain fixed-2-decimal text with thousands separators: 123456 becomes "1,234.56". */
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

/** Display text with a currency code. Always 2 decimals so it matches the stored cents. */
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

function parseBps(text: string, decimalSep: DecimalSep, max: number, message: string): number {
  const raw = normalizeDecimalInput(text, decimalSep).trim();
  if (!raw) return 0;
  if (!RATE_RE.test(raw)) throw new RangeError(message);
  const [whole, frac = ''] = raw.split('.') as [string, string?];
  const bps = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (bps > max) throw new RangeError(message);
  return bps;
}

/** Tax rate text such as "8.25" into basis points (825). Empty text gives 0 (no tax). */
export function parseRatePercent(text: string, decimalSep: DecimalSep = '.'): number {
  return parseBps(text, decimalSep, MAX_BPS, 'Enter a tax rate like 8 or 8.25 (percent, at most 100)');
}

/** Parts markup text such as "25" into basis points (2500). Empty text gives 0 (no markup). */
export function parseMarkupPercent(text: string, decimalSep: DecimalSep = '.'): number {
  return parseBps(text, decimalSep, MAX_MARKUP_BPS, 'Enter a markup like 25 or 12.5 (percent, at most 500)');
}

/** 825 gives "8.25", 800 gives "8", 0 gives "0". */
export function formatRatePercent(bps: number, decimalSep: DecimalSep = '.'): string {
  return formatQuantity(bps, decimalSep);
}

/** Edit-box text for a money TextInput: no grouping, device separator. 125000 gives "1250.00" or "1250,00". */
export function formatMinorForEdit(minor: number, decimalSep: DecimalSep = '.'): string {
  return toEditText(plainMinor(minor), decimalSep);
}

/** Labor time text "1:30", "0:45" or "2" (hours) into whole minutes. Zero is rejected. */
export function parseMinutes(text: string): number {
  const m = MINUTES_RE.exec(text.trim());
  if (!m) throw new RangeError('Enter labor time as hours and minutes, like 1:30 or 0:45');
  const minutes = Number(m[1]) * 60 + Number(m[2] ?? '0');
  if (minutes < 1) throw new RangeError('Labor time must be more than zero');
  if (minutes > MAX_MINUTES) throw new RangeError('That labor time is too large');
  return minutes;
}

/** 90 gives "1:30", 45 gives "0:45", 600 gives "10:00". */
export function formatMinutes(minutes: number): string {
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

/** round-half-up(n / d) for a non-negative BigInt n and a positive BigInt d. */
export function roundHalfUp(n: bigint, d: bigint): number {
  if (n < 0n || d < 1n) throw new RangeError('Amounts must be non-negative integers');
  return Number((n * 2n + d) / (2n * d));
}

function assertInt(...values: readonly number[]): void {
  if (values.some((v) => !Number.isSafeInteger(v) || v < 0)) throw new RangeError('Amounts must be non-negative integers');
}

/** round-half-up(a * b / divisor) for non-negative integers, exact through BigInt. */
export function mulDivRoundHalfUp(a: number, b: number, divisor: number): number {
  assertInt(a, b);
  if (!Number.isSafeInteger(divisor) || divisor < 1) throw new RangeError('Divisor must be a positive integer');
  return roundHalfUp(BigInt(a) * BigInt(b), BigInt(divisor));
}

/** Tax in minor units: round-half-up(subtotal x rate in basis points / 10,000). */
export function taxMinor(subtotalMinor: number, bps: number): number {
  return mulDivRoundHalfUp(subtotalMinor, bps, 10_000);
}
