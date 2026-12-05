/**
 * Amounts are integer minor units of their own currency (cents, yen, fils). Rates are integer micro-units
 * (rate x 1,000,000). Conversion uses BigInt so no float ever touches a stored or shown figure, and rounds half-up once.
 */
import { currencyExponent } from './currencies.ts';
import { normalizeDecimalInput, toEditText, type DecimalSep } from './decimalInput.ts';

/** Largest stored amount in minor units. Keeps every sum inside the safe-integer range. */
export const MAX_MINOR = 10_000_000_000_000;
export const MAX_RATE_MICROS = 1_000_000_000_000;
const RATE_RE = /^\d{1,6}(\.\d{1,6})?$/;

const pow10 = (n: number): bigint => 10n ** BigInt(n);

/** Strict amount parsing into minor units for the currency: no sign, no more decimals than the currency has. Empty gives null. */
export function parseAmount(text: string, currency: string, decimalSep: DecimalSep = '.'): number | null {
  const exp = currencyExponent(currency);
  const raw = normalizeDecimalInput(text, decimalSep).trim();
  if (!raw) return null;
  const pattern = exp === 0 ? /^\d{1,3}(,\d{3})*$|^\d+$/ : new RegExp(`^(\\d{1,3}(,\\d{3})*|\\d+)(\\.\\d{1,${exp}})?$`);
  if (!pattern.test(raw)) {
    throw new RangeError(exp === 0 ? 'Enter a whole amount (this currency has no decimals)' : `Enter an amount like 1250 or 1,250.50 (no negatives, at most ${exp} decimals)`);
  }
  const [whole = '0', frac = ''] = raw.replace(/,/g, '').split('.');
  const minor = BigInt(whole) * pow10(exp) + BigInt((frac + '000').slice(0, exp) || '0');
  if (minor > BigInt(MAX_MINOR)) throw new RangeError('That amount is too large');
  return Number(minor);
}

/** Plain text with exactly the currency's decimals and no grouping, for CSV and edit boxes. */
export function plainAmount(minor: number, currency: string): string {
  const exp = currencyExponent(currency);
  const abs = Math.abs(minor);
  const sign = minor < 0 ? '-' : '';
  if (exp === 0) return `${sign}${abs}`;
  const unit = 10 ** exp;
  return `${sign}${Math.floor(abs / unit)}.${String(abs % unit).padStart(exp, '0')}`;
}

export function amountForEdit(minor: number, currency: string, sep: DecimalSep = '.'): string {
  return toEditText(plainAmount(minor, currency), sep);
}

/** Display text such as "$1,234.50" or "JPY 1,234". Display follows the device; storage and CSV keep ".". */
export function formatAmount(minor: number, currency: string, locale?: string): string {
  const exp = currencyExponent(currency);
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: exp, maximumFractionDigits: exp }).format(minor / 10 ** exp);
  } catch {
    return `${currency} ${plainAmount(minor, currency)}`;
  }
}

/** Rate text such as "1.0842" into micro-units (1084200). Strict: positive, at most 6 decimals. Rates are never grouped, so a single "." or "," is the decimal mark whatever the device separator. */
export function parseRateMicros(text: string): number {
  const trimmed = text.trim();
  const marks = trimmed.replace(/[^.,]/g, '').length;
  const raw = marks === 1 ? trimmed.replace(',', '.') : trimmed;
  if (!RATE_RE.test(raw)) throw new RangeError('Enter a rate like 1.0842 (at most 6 decimals)');
  const [whole = '0', frac = ''] = raw.split('.');
  const micros = Number(whole) * 1_000_000 + Number((frac + '000000').slice(0, 6));
  if (micros < 1) throw new RangeError('A rate must be more than zero');
  if (micros > MAX_RATE_MICROS) throw new RangeError('That rate is too large');
  return micros;
}

/** 1084200 gives "1.0842", 2000000 gives "2", 500 gives "0.0005". */
export function formatRate(micros: number, decimalSep: DecimalSep = '.'): string {
  const whole = Math.floor(micros / 1_000_000);
  const frac = String(micros % 1_000_000).padStart(6, '0').replace(/0+$/, '');
  return toEditText(frac ? `${whole}.${frac}` : String(whole), decimalSep);
}

/**
 * Converts a balance in `from` minor units into `to` minor units: round-half-up(balance x rateMicros / 1,000,000)
 * after aligning minor-unit exponents. The same currency is returned unchanged.
 */
export function convertMinor(balanceMinor: number, from: string, to: string, rateMicros: number): number {
  if (!Number.isSafeInteger(balanceMinor) || balanceMinor < 0) throw new RangeError('Balances must be non-negative integers');
  if (from === to) return balanceMinor;
  if (!Number.isSafeInteger(rateMicros) || rateMicros < 1) throw new RangeError('A rate must be a positive integer of micro-units');
  const num = BigInt(balanceMinor) * BigInt(rateMicros) * pow10(currencyExponent(to));
  const den = pow10(currencyExponent(from)) * 1_000_000n;
  const result = (num * 2n + den) / (2n * den);
  if (result > BigInt(MAX_MINOR)) throw new RangeError('That converted amount is too large');
  return Number(result);
}
