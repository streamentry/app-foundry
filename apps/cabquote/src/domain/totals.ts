import { formatQuantity, formatRatePercent, lineTotalMinor, plainMinor, taxMinor } from './money.ts';
import type { Line, Totals } from './types.ts';

/** One line's amount: round-half-up(quantity x unit price), done once per line. */
export function lineAmount(line: Pick<Line, 'qtyHundredths' | 'unitPriceMinor'>): number {
  return lineTotalMinor(line.qtyHundredths, line.unitPriceMinor);
}

/**
 * Subtotal is the sum of the rounded line amounts. The discount comes off the subtotal, and the optional tax is
 * round-half-up(taxable x rate) once on the discounted amount. A rate of 0 means no tax line at all.
 */
export function totalsOf(lines: readonly Pick<Line, 'qtyHundredths' | 'unitPriceMinor'>[], discountMinor: number, taxBps: number): Totals {
  const subtotalMinor = lines.reduce((sum, l) => sum + lineAmount(l), 0);
  if (!Number.isSafeInteger(discountMinor) || discountMinor < 0) throw new RangeError('The discount must be zero or more');
  if (discountMinor > subtotalMinor) throw new RangeError('The discount cannot be more than the subtotal');
  const taxableMinor = subtotalMinor - discountMinor;
  const tax = taxMinor(taxableMinor, taxBps);
  return { subtotalMinor, discountMinor, taxableMinor, taxMinor: tax, totalMinor: taxableMinor + tax };
}

/** "2.5 hr x 120.00 = 300.00": the arithmetic behind a line, so the figure can be checked by hand. */
export function lineFormula(line: Pick<Line, 'qtyHundredths' | 'unitPriceMinor' | 'unit'>): string {
  return `${formatQuantity(line.qtyHundredths)} ${line.unit} x ${plainMinor(line.unitPriceMinor)} = ${plainMinor(lineAmount(line))}`;
}

/** "Tax 8.25% of 305.00 = 25.16". Empty when no tax rate is set. */
export function taxFormula(totals: Totals, taxBps: number): string {
  if (taxBps === 0) return '';
  return `${formatRatePercent(taxBps)}% of ${plainMinor(totals.taxableMinor)} = ${plainMinor(totals.taxMinor)}`;
}
