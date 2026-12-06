/** Strict parsers for typed measurements. Pure, so they run under Node tests. */
import { normalizeDecimalInput, type DecimalSep } from './decimalInput.ts';
import { mulDivRoundHalfUp } from './money.ts';
import { MAX_COUNT, MAX_DIMENSION_H, MAX_MINUTES } from './types.ts';

const HUNDREDTHS_RE = /^\d{1,6}(\.\d{1,2})?$/;

/** Text such as "12.5" into hundredths (1250). Zero is allowed only when `allowZero` is true. */
export function parseHundredths(text: string, label: string, max: number, sep: DecimalSep = '.', allowZero = false): number {
  const raw = normalizeDecimalInput(text, sep).trim();
  if (!HUNDREDTHS_RE.test(raw)) throw new RangeError(`${label}: enter a number like 12 or 12.5 (no negatives, at most 2 decimals)`);
  const [whole, frac = ''] = raw.split('.') as [string, string?];
  const value = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (value === 0 && !allowZero) throw new RangeError(`${label} must be more than zero`);
  if (value > max) throw new RangeError(`${label} is too large`);
  return value;
}

/** A room dimension in hundredths of a foot or metre. Must be more than zero. */
export const parseDimension = (text: string, label: string, sep: DecimalSep = '.'): number =>
  parseHundredths(text, label, MAX_DIMENSION_H, sep);

/** Whole count, empty text is zero. */
export function parseCount(text: string, label: string, max = MAX_COUNT): number {
  const raw = text.trim();
  if (!raw) return 0;
  if (!/^\d{1,4}$/.test(raw) || Number(raw) > max) throw new RangeError(`${label}: enter a whole number from 0 to ${max}`);
  return Number(raw);
}

/**
 * Labor time into whole minutes. "1:30" is one hour thirty; "1.5" is decimal hours, rounded half-up to the
 * minute. Empty text is zero.
 */
export function parseMinutes(text: string, sep: DecimalSep = '.'): number {
  const raw = text.trim();
  if (!raw) return 0;
  const clock = /^(\d{1,4}):([0-5]\d)$/.exec(raw);
  const minutes = clock
    ? Number(clock[1]) * 60 + Number(clock[2])
    : mulDivRoundHalfUp(parseHundredths(raw, 'Labor time', MAX_MINUTES, sep, true), 60, 100);
  if (minutes > MAX_MINUTES) throw new RangeError('Labor time is too large');
  return minutes;
}

/** 90 gives "1:30". */
export function formatMinutes(minutes: number): string {
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}
