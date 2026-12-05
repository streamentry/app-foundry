import { normalizeDecimalInput } from './decimalInput.ts';

/** Tach / Hobbs hours are stored as integer tenths: 1,234.5 hr is exactly 12345. */

/** 999,999.9 hr. */
export const MAX_TENTHS = 9_999_999;

/** Strict parsing into integer tenths. Accepts "12", "12.5", "1,234.5". Null for an empty string. */
export function parseTenths(text: string, decimalSep: '.' | ',' = '.'): number | null {
  const raw = normalizeDecimalInput(text, decimalSep).trim();
  if (!raw) return null;
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d)?$/.test(raw)) throw new RangeError('Enter hours like 1234.5 (one decimal place at most)');
  const [whole = '0', frac = '0'] = raw.replace(/,/g, '').split('.');
  const tenths = Number(whole) * 10 + Number(frac);
  if (!Number.isSafeInteger(tenths) || tenths > MAX_TENTHS) throw new RangeError('That is more hours than TailLog can record');
  return tenths;
}

/**
 * Fixed one decimal with thousands separators, for tabular alignment: 12345 becomes "1,234.5".
 * With decimalSep "," the separators swap ("1.234,5") for on-screen text. CSV keeps the "." default.
 */
export function formatTenths(tenths: number, decimalSep: '.' | ',' = '.'): string {
  const group = decimalSep === ',' ? '.' : ',';
  const sign = tenths < 0 ? '-' : '';
  const t = Math.abs(tenths);
  const whole = Math.floor(t / 10).toString().replace(/\B(?=(\d{3})+(?!\d))/g, group);
  return `${sign}${whole}${decimalSep}${t % 10}`;
}

/** Plain editable form without separators: 12345 becomes "1234.5". */
export function tenthsInput(tenths: number, decimalSep: '.' | ',' = '.'): string {
  return `${Math.floor(tenths / 10)}${decimalSep}${tenths % 10}`;
}
