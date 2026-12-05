/**
 * Number parsing and formatting for AmpBench. Pure functions, no device dependencies.
 * Physics quantities are plain floating-point numbers; every displayed figure states its rounding.
 */

/** Largest magnitude accepted for any entered quantity. Keeps every result finite and printable. */
export const MAX_INPUT = 1e9;

import { normalizeDecimalInput, type DecimalSeparator } from './decimalInput.ts';

const PLAIN_NUMBER = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;

/**
 * Strict, locale-tolerant parse: "12.5" and "12,5" are both 12.5. Returns null for empty text and throws a
 * RangeError with a plain-language message for anything else that is not a number.
 */
export function parseNumber(text: string, decimalSep: DecimalSeparator = '.'): number | null {
  const trimmed = normalizeDecimalInput(text, decimalSep).trim();
  if (trimmed === '') return null;
  const commas = trimmed.split(',').length - 1;
  if (commas > 1 || (commas === 1 && trimmed.includes('.'))) {
    throw new RangeError('Use a single decimal mark and no thousands separators.');
  }
  const normalised = trimmed.replace(',', '.');
  if (!PLAIN_NUMBER.test(normalised)) throw new RangeError('Enter a number such as 12.5.');
  const value = Number(normalised);
  if (!Number.isFinite(value)) throw new RangeError('Enter a number such as 12.5.');
  return value;
}

export interface Reading {
  readonly value: number | null;
  readonly error: string | null;
}

/** Reads a field that must be a positive number. Empty is "not entered", not an error. */
export function readPositive(text: string, decimalSep: DecimalSeparator = '.'): Reading {
  try {
    const value = parseNumber(text, decimalSep);
    if (value === null) return { value: null, error: null };
    if (value <= 0) return { value: null, error: 'Must be greater than zero.' };
    if (value > MAX_INPUT) return { value: null, error: 'That is too large to be meaningful.' };
    return { value, error: null };
  } catch (e: unknown) {
    return { value: null, error: e instanceof Error ? e.message : 'Enter a number such as 12.5.' };
  }
}

function trimZeros(text: string): string {
  return text.includes('.') ? text.replace(/0+$/, '').replace(/\.$/, '') : text;
}

/** Rounds to `digits` significant figures and prints plain decimal text without trailing zeros. */
export function formatSig(value: number, digits = 3): string {
  if (!Number.isFinite(value)) throw new RangeError('Cannot format a number that is not finite');
  if (value === 0) return '0';
  const rounded = Number(value.toPrecision(digits));
  const magnitude = Math.floor(Math.log10(Math.abs(rounded)));
  const decimals = Math.min(100, Math.max(0, digits - 1 - magnitude));
  return trimZeros(rounded.toFixed(decimals));
}

/** Six significant figures: used when a value is substituted into the next line of working. */
export const plain = (value: number): string => formatSig(value, 6);

/** Ten significant figures: the "exact value" shown on tap. */
export const formatExact = (value: number): string => formatSig(value, 10);

// ───────────────────────── CSV ─────────────────────────

/** CSV cell with spreadsheet formula-injection protection. */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export function newId(prefix: string, now = Date.now(), random = Math.random): string {
  return `${prefix}_${now.toString(36)}${Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0')}`;
}
