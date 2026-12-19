import { unit, type UnitId, type UnitRule } from './units.ts';

/** What a conversion produced. `none` means the input has no value in that unit (a zero fuel figure). */
export type Converted =
  | { readonly kind: 'value'; readonly value: number; readonly belowAbsoluteZero: boolean }
  | { readonly kind: 'none' };

function toBase(value: number, rule: UnitRule): number {
  switch (rule.kind) {
    case 'linear': return value * rule.factor;
    case 'affine': return (value + rule.offset) * rule.scale;
    case 'inverse': return rule.k / value;
  }
}

function fromBase(base: number, rule: UnitRule): number {
  switch (rule.kind) {
    case 'linear': return base / rule.factor;
    case 'affine': return base / rule.scale - rule.offset;
    case 'inverse': return rule.k / base;
  }
}

/** Converts between two units of the same category. Callers keep both units in one category. */
export function convert(value: number, from: UnitId, to: UnitId): Converted {
  if (!Number.isFinite(value)) return { kind: 'none' };
  const fromRule = unit(from).rule;
  const toRule = unit(to).rule;
  if (from === to) return { kind: 'value', value, belowAbsoluteZero: fromRule.kind === 'affine' && toBase(value, fromRule) < 0 };
  // Two reciprocal units (km/L and mpg) are proportional to each other, so 0 stays 0 instead of passing through ∞.
  if (fromRule.kind === 'inverse' && toRule.kind === 'inverse') return { kind: 'value', value: (value * toRule.k) / fromRule.k, belowAbsoluteZero: false };
  const base = toBase(value, fromRule);
  if (!Number.isFinite(base)) return { kind: 'none' };
  const out = fromBase(base, toRule);
  if (!Number.isFinite(out)) return { kind: 'none' };
  // Kelvin below zero has no physical meaning; the screen says so instead of hiding the arithmetic.
  return { kind: 'value', value: out, belowAbsoluteZero: fromRule.kind === 'affine' && base < 0 };
}

/** Rounds to `digits` significant digits and removes binary noise (2.5399999999999996 → 2.54). */
export function roundSignificant(value: number, digits: number): number {
  if (value === 0 || !Number.isFinite(value)) return value === 0 ? 0 : value;
  const rounded = Number(value.toPrecision(Math.min(Math.max(Math.round(digits), 1), 15)));
  return Object.is(rounded, -0) ? 0 : rounded;
}

/** Locale number symbols. Digits stay Western (0–9) in every language so they match the keypad. */
export interface NumberSymbols { readonly decimal: string; readonly group: string }

/** Reads the decimal and group marks from a sample formatted as 1234567.5 ("1,234,567.5", "1.234.567,5", "1 234 567,5"). */
export function symbolsFromSample(sample: string): NumberSymbols {
  const clean = sample.replace(/[\u200e\u200f\u061c]/g, '');
  const lastFive = clean.lastIndexOf('5');
  const lastSeven = clean.lastIndexOf('7');
  const decimal = lastFive > lastSeven + 1 ? clean.slice(lastSeven + 1, lastFive) : '.';
  const between = clean.indexOf('1') >= 0 && clean.indexOf('2') > clean.indexOf('1') + 1
    ? clean.slice(clean.indexOf('1') + 1, clean.indexOf('2'))
    : '';
  const group = between === decimal ? '' : between;
  return { decimal: decimal || '.', group };
}

/** Groups an unsigned integer string in threes ("1234567" → "1,234,567"). */
function groupDigits(int: string, group: string): string {
  if (!group || int.length <= 4) return int;
  let out = '';
  for (let i = 0; i < int.length; i += 1) {
    if (i > 0 && (int.length - i) % 3 === 0) out += group;
    out += int[i];
  }
  return out;
}

const SUPERSCRIPT: Readonly<Record<string, string>> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻',
};

/** Plain decimal text of a finite number with no exponent ("0.000012", "123400000"). */
function plainDecimal(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1e21) return abs.toFixed(0);
  const text = String(abs);
  if (!text.includes('e')) return text;
  return abs.toFixed(20).replace(/0+$/, '').replace(/\.$/, '');
}

/**
 * Formats a result for display: `digits` significant digits, locale marks, Western digits. Very large or very small
 * magnitudes use "1.23 × 10¹²" so the plate never overflows. Returns plain text for screen readers as `spoken`.
 */
export function formatNumber(value: number, digits: number, symbols: NumberSymbols): { text: string; spoken: string } {
  const rounded = roundSignificant(value, digits);
  const sign = rounded < 0 ? '−' : '';
  const abs = Math.abs(rounded);
  if (abs !== 0 && (abs >= 1e12 || abs < 1e-6)) {
    const [mantissa = '0', exponent = '0'] = abs.toExponential(Math.max(digits - 1, 0)).split('e');
    const m = mantissa.includes('.') ? mantissa.replace(/0+$/, '').replace(/\.$/, '') : mantissa;
    const mText = m.replace('.', symbols.decimal);
    const exp = String(Number(exponent));
    const sup = [...exp].map((ch) => SUPERSCRIPT[ch] ?? ch).join('');
    return { text: `${sign}${mText} × 10${sup}`, spoken: `${sign ? '-' : ''}${mText} × 10^${exp}` };
  }
  const [int = '0', frac = ''] = plainDecimal(abs).split('.');
  const body = groupDigits(int, symbols.group) + (frac ? symbols.decimal + frac : '');
  return { text: sign + body, spoken: (sign ? '-' : '') + body };
}
