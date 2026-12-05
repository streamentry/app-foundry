/**
 * Units and number entry. Stored quantities are integers only:
 *  - lengths in tenths of an inch,
 *  - area in hundredths of a square foot,
 *  - squares and quantities in hundredths,
 *  - money in cents, rates in basis points (1 bp = 0.01 %).
 */
import type { DecimalSep } from './decimalInput.ts';
import { withDecimalSep } from './decimalInput.ts';
import { groupedScaled, parseScaled, plainScaled, roundDiv } from './text.ts';

export type UnitSystem = 'imperial' | 'metric';
export const UNIT_SYSTEMS = ['imperial', 'metric'] as const;
export const UNIT_LABELS: Readonly<Record<UnitSystem, string>> = { imperial: 'Feet and inches', metric: 'Metres' };

/** One foot is 120 tenths of an inch. */
export const TENTHS_PER_FOOT = 120;
export const MAX_LENGTH_TENTHS = 120_000; // 1,000 ft for a plane side
export const MAX_LINEAR_TENTHS = 12_000_000; // 100,000 ft for a job-level run
export const MAX_MONEY_CENTS = 100_000_000_00;
export const MAX_QTY_CENTI = 100_000_000;
export const MAX_BASIS_POINTS = 10_000;

// ───────────────────────── Lengths ─────────────────────────

/** Feet (whole) and inches (one decimal, 0 to under 12) into tenths of an inch. Both empty gives null. */
export function parseFeetInches(feetText: string, inchText: string, decimalSep: DecimalSep = '.'): number | null {
  const feet = parseScaled(feetText, 0, 'Feet', decimalSep);
  const inches = parseScaled(inchText, 1, 'Inches', decimalSep);
  if (feet === null && inches === null) return null;
  if ((inches ?? 0) >= 120) throw new RangeError('Inches must be under 12; use the feet box for more');
  return (feet ?? 0) * TENTHS_PER_FOOT + (inches ?? 0);
}

/** Decimal feet (two places) into tenths of an inch, rounded half up. */
export function parseDecimalFeet(text: string, label = 'Length', decimalSep: DecimalSep = '.'): number | null {
  const hundredths = parseScaled(text, 2, label, decimalSep);
  return hundredths === null ? null : roundDiv(hundredths * TENTHS_PER_FOOT, 100);
}

/** Metres (two places) into tenths of an inch, rounded half up. 1 in = 2.54 cm. */
export function parseMetres(text: string, label = 'Length', decimalSep: DecimalSep = '.'): number | null {
  const cm = parseScaled(text, 2, label, decimalSep);
  return cm === null ? null : roundDiv(cm * 1000, 254);
}

export function tenthsToCentimetres(tenths: number): number {
  return roundDiv(tenths * 254, 1000);
}

/** Split tenths into whole feet and inch tenths for two entry boxes. */
export function splitFeetInches(tenths: number): { feet: number; inchTenths: number } {
  return { feet: Math.floor(tenths / TENTHS_PER_FOOT), inchTenths: tenths % TENTHS_PER_FOOT };
}

export function feetBox(tenths: number): string {
  return String(splitFeetInches(tenths).feet);
}

export function inchBox(tenths: number, decimalSep: DecimalSep = '.'): string {
  const { inchTenths } = splitFeetInches(tenths);
  return inchTenths === 0 ? '' : plainScaled(inchTenths, 1, decimalSep);
}

export function decimalFeetBox(tenths: number, decimalSep: DecimalSep = '.'): string {
  return plainScaled(roundDiv(tenths * 100, TENTHS_PER_FOOT), 2, decimalSep);
}

export function metresBox(tenths: number, decimalSep: DecimalSep = '.'): string {
  return plainScaled(tenthsToCentimetres(tenths), 2, decimalSep);
}

/** Display text, for example "24 ft 6.5 in" or "7.47 m". */
export function formatLength(tenths: number, units: UnitSystem, locale?: string): string {
  if (units === 'metric') return `${groupedScaled(tenthsToCentimetres(tenths), 2, locale)} m`;
  const { feet, inchTenths } = splitFeetInches(tenths);
  const inches = inchTenths === 0 ? '' : ` ${plainScaled(inchTenths, 1).replace(/\.0$/, '')} in`;
  return `${new Intl.NumberFormat(locale).format(feet)} ft${inches}`;
}

/** Linear run for totals: decimal feet, or metres. */
export function formatRun(tenths: number, units: UnitSystem, locale?: string): string {
  if (units === 'metric') return `${groupedScaled(tenthsToCentimetres(tenths), 2, locale)} m`;
  return `${groupedScaled(roundDiv(tenths * 100, TENTHS_PER_FOOT), 2, locale)} ft`;
}

// ───────────────────────── Money, rates, quantities ─────────────────────────

export function parseMoney(text: string, decimalSep: DecimalSep = '.'): number | null {
  const cents = parseScaled(text, 2, 'Price', decimalSep);
  if (cents !== null && cents > MAX_MONEY_CENTS) throw new RangeError('Price: that amount is too large');
  return cents;
}

export function moneyBox(cents: number | null, decimalSep: DecimalSep = '.'): string {
  return cents === null ? '' : plainScaled(cents, 2, decimalSep);
}

/** Money with a symbol, e.g. "$1,234.50". The symbol is the owner's own setting. */
export function formatMoney(cents: number, symbol: string, locale?: string): string {
  return `${symbol}${groupedScaled(cents, 2, locale)}`;
}

/** Percentage with up to two decimals into basis points: "7.25" gives 725. */
export function parsePercent(text: string, label: string, maxBp = MAX_BASIS_POINTS, decimalSep: DecimalSep = '.'): number | null {
  const bp = parseScaled(text, 2, label, decimalSep);
  if (bp !== null && bp > maxBp) throw new RangeError(`${label}: must be ${plainScaled(maxBp, 2).replace(/\.00$/, '')} % or less`);
  return bp;
}

export function percentBox(bp: number, decimalSep: DecimalSep = '.'): string {
  return withDecimalSep(plainScaled(bp, 2).replace(/\.?0+$/, '') || '0', decimalSep);
}

export function formatPercent(bp: number, locale?: string): string {
  return `${new Intl.NumberFormat(locale, { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(bp / 100)} %`;
}

export function parseQuantity(text: string, decimalSep: DecimalSep = '.'): number | null {
  const centi = parseScaled(text, 2, 'Quantity', decimalSep);
  if (centi !== null && centi > MAX_QTY_CENTI) throw new RangeError('Quantity: that number is too large');
  return centi;
}

export function quantityBox(centi: number, decimalSep: DecimalSep = '.'): string {
  return withDecimalSep(plainScaled(centi, 2).replace(/\.?0+$/, '') || '0', decimalSep);
}

export function formatCenti(centi: number, locale?: string): string {
  return groupedScaled(centi, 2, locale);
}

/** Bundles per square in tenths ("3" gives 30, "3.3" gives 33). */
export function parseBundlesPerSquare(text: string, decimalSep: DecimalSep = '.'): number | null {
  const tenths = parseScaled(text, 1, 'Bundles per square', decimalSep);
  if (tenths !== null && (tenths < 10 || tenths > 100)) throw new RangeError('Bundles per square: enter 1 to 10');
  return tenths;
}

export function bundlesBox(tenths: number, decimalSep: DecimalSep = '.'): string {
  return withDecimalSep(plainScaled(tenths, 1).replace(/\.0$/, ''), decimalSep);
}

// ───────────────────────── Length entry boxes ─────────────────────────

/** 'plane' sides use feet and inches; 'run' totals use decimal feet. Metric jobs use metres for both. */
export type LengthMode = 'plane' | 'run';
export interface LengthDraft { readonly a: string; readonly b: string }

export function parseLengthDraft(units: UnitSystem, mode: LengthMode, draft: LengthDraft, label: string, decimalSep: DecimalSep = '.'): number | null {
  if (units === 'metric') return parseMetres(draft.a, label, decimalSep);
  return mode === 'plane' ? parseFeetInches(draft.a, draft.b, decimalSep) : parseDecimalFeet(draft.a, label, decimalSep);
}

export function lengthDraft(units: UnitSystem, mode: LengthMode, tenths: number | null, decimalSep: DecimalSep = '.'): LengthDraft {
  if (tenths === null) return { a: '', b: '' };
  if (units === 'metric') return { a: metresBox(tenths, decimalSep), b: '' };
  return mode === 'plane' ? { a: feetBox(tenths), b: inchBox(tenths, decimalSep) } : { a: decimalFeetBox(tenths, decimalSep), b: '' };
}
