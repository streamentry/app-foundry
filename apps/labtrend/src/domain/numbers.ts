/**
 * Typed decimals as integer mantissas. A lab value is stored as value x 10^decimals of its test, so 5.7 at
 * one decimal is 57 and 5 at one decimal is 50. Nothing is ever rounded: text with more decimals than
 * the test allows is rejected. Percent changes are integer basis points, rounded half away from zero once.
 */
import { normalizeDecimalInput, toEditText, type DecimalSep } from './decimalInput.ts';
import { MAX_DECIMALS, MAX_MANTISSA } from './types.ts';

const NUMBER_RE = /^(\d{0,7})(?:\.(\d+))?$/;

function split(text: string, sep: DecimalSep, decimals?: number): { readonly whole: string; readonly frac: string } {
  const raw = normalizeDecimalInput(text, sep, decimals).trim();
  if (!raw) throw new RangeError('Enter a number');
  const m = NUMBER_RE.exec(raw);
  if (!m || (!m[1] && !m[2])) throw new RangeError('Enter a number like 5.7 (digits only, no sign or unit)');
  return { whole: m[1] ?? '', frac: m[2] ?? '' };
}

/** Parses text at exactly `decimals` places. "5" at 1 decimal is 50. Too many decimals is rejected, never rounded. */
export function parseFixed(text: string, decimals: number, sep: DecimalSep = '.'): number {
  const { whole, frac } = split(text, sep, decimals);
  if (frac.length > decimals) {
    throw new RangeError(decimals === 0
      ? 'This test uses whole numbers. Edit the test to allow decimals.'
      : `This test uses ${decimals} decimal${decimals === 1 ? '' : 's'}. Edit the test to allow more.`);
  }
  const mantissa = Number(whole || '0') * 10 ** decimals + Number(frac.padEnd(decimals, '0') || '0');
  if (!Number.isSafeInteger(mantissa) || mantissa > MAX_MANTISSA) throw new RangeError('That number is too large');
  return mantissa;
}

/** Parses text keeping the decimals as typed (up to three): "12.50" is 1250 at 2 decimals. */
export function parseFlexible(text: string, sep: DecimalSep = '.'): { readonly mantissa: number; readonly decimals: number } {
  const { frac } = split(text, sep);
  if (frac.length > MAX_DECIMALS) throw new RangeError('Use at most 3 decimals');
  const decimals = frac.length;
  return { mantissa: parseFixed(text, decimals, sep), decimals };
}

/** Optional range end: empty text is null. */
export function parseOptionalFixed(text: string, decimals: number, sep: DecimalSep = '.'): number | null {
  return text.trim() ? parseFixed(text, decimals, sep) : null;
}

/** Exact text at the stored decimals: 50 at 1 decimal is "5.0". Uses "." unless the device separator is ",". */
export function formatValue(mantissa: number, decimals: number, sep: DecimalSep = '.'): string {
  const negative = mantissa < 0;
  const digits = String(Math.abs(mantissa)).padStart(decimals + 1, '0');
  const whole = digits.slice(0, digits.length - decimals);
  const frac = digits.slice(digits.length - decimals);
  const canonical = `${negative ? '-' : ''}${decimals > 0 ? `${whole}.${frac}` : whole}`;
  return toEditText(canonical, sep);
}

/** Like formatValue with an explicit plus for increases. */
export function formatSigned(mantissa: number, decimals: number, sep: DecimalSep = '.'): string {
  return `${mantissa > 0 ? '+' : ''}${formatValue(mantissa, decimals, sep)}`;
}

/** round-half-up(a x b / divisor) for non-negative integers, exact through BigInt. */
export function mulDivRoundHalfUp(a: number, b: number, divisor: number): number {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < 0) throw new RangeError('Amounts must be non-negative integers');
  if (!Number.isSafeInteger(divisor) || divisor < 1) throw new RangeError('Divisor must be a positive integer');
  const d = BigInt(divisor);
  return Number((BigInt(a) * BigInt(b) * 2n + d) / (2n * d));
}

/** Change in basis points: round-half-up(|v - p| x 10,000 / p), sign restored. Null when p is 0. */
export function percentChangeBps(previous: number, current: number): number | null {
  if (previous === 0) return null;
  const magnitude = mulDivRoundHalfUp(Math.abs(current - previous), 10_000, previous);
  return current < previous ? -magnitude : magnitude;
}

/** 526 gives "5.26", -526 gives "-5.26". No percent sign. */
export function formatBps(bps: number, sep: DecimalSep = '.'): string {
  const abs = Math.abs(bps);
  return toEditText(`${bps < 0 ? '-' : ''}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`, sep);
}
