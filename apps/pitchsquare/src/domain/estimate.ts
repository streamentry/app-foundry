/**
 * Estimate arithmetic, all in integer cents.
 *   line amount = quantity x unit price, rounded half up to the cent
 *   subtotal    = sum of line amounts
 *   tax         = subtotal x tax rate (basis points), rounded half up to the cent
 *   total       = subtotal + tax
 * A line with no price counts as zero and is reported as unpriced; nothing is guessed.
 */
import type { Job, JobLine, Measure, PriceItem } from './model.ts';
import { sortByPosition } from './model.ts';
import type { RoofTotals } from './roof.ts';
import { roundDiv } from './text.ts';
import { formatCenti, formatMoney, quantityBox, TENTHS_PER_FOOT } from './units.ts';

/** Measured quantity in hundredths of the line's unit for a quantity source, or null when typed. */
export function measuredQty(measure: Measure, totals: RoofTotals): number | null {
  const ft = (tenths: number): number => roundDiv(tenths * 100, TENTHS_PER_FOOT);
  const { linear } = totals;
  switch (measure) {
    case 'squares': return totals.squaresCenti;
    case 'squaresWaste': return totals.squaresWasteCenti;
    case 'bundles': return totals.bundles * 100;
    case 'eaves': return ft(linear.eavesT);
    case 'rakes': return ft(linear.rakesT);
    case 'ridges': return ft(linear.ridgesT);
    case 'hips': return ft(linear.hipsT);
    case 'valleys': return ft(linear.valleysT);
    case 'starter': return ft(linear.starterT);
    case 'ridgeCap': return ft(linear.ridgeCapT);
    case 'eavesRakes': return ft(linear.eavesRakesT);
    case 'none': return null;
  }
}

export interface LineResult {
  readonly line: JobLine;
  /** Quantity in hundredths of the unit. */
  readonly qtyCenti: number;
  readonly source: 'typed' | 'measured' | 'default';
  readonly amountCents: number;
  readonly unpriced: boolean;
}

export function lineResult(line: JobLine, totals: RoofTotals): LineResult {
  const measured = measuredQty(line.measure, totals);
  const typed = line.qtyCenti;
  const qtyCenti = typed ?? measured ?? 100;
  const source = typed !== null ? 'typed' : measured !== null ? 'measured' : 'default';
  const unpriced = line.unitPriceCents === null;
  const amountCents = unpriced ? 0 : roundDiv(qtyCenti * (line.unitPriceCents ?? 0), 100);
  return { line, qtyCenti, source, amountCents, unpriced };
}

export interface EstimateTotals {
  readonly lines: readonly LineResult[];
  readonly subtotalCents: number;
  readonly taxCents: number;
  readonly totalCents: number;
  readonly unpricedCount: number;
}

export function estimateTotals(job: Pick<Job, 'taxBp'>, lines: readonly JobLine[], totals: RoofTotals): EstimateTotals {
  const results = sortByPosition(lines).map((l) => lineResult(l, totals));
  const subtotalCents = results.reduce((sum, r) => sum + r.amountCents, 0);
  const taxCents = roundDiv(subtotalCents * job.taxBp, 10_000);
  return {
    lines: results,
    subtotalCents,
    taxCents,
    totalCents: subtotalCents + taxCents,
    unpricedCount: results.filter((r) => r.unpriced).length,
  };
}

/** A new estimate line copied from a price-list item. */
export function lineFromItem(item: PriceItem, id: string, jobId: string, position: number): JobLine {
  return {
    id, jobId, name: item.name, unit: item.unit, measure: item.measure, unitPriceCents: item.priceCents, qtyCenti: null, position,
  };
}

/** Audit text, e.g. "7.38 x $120.00 = $885.60". */
export function lineFormula(result: LineResult, symbol: string, locale?: string): string {
  if (result.unpriced) return 'No price yet. Counted as zero.';
  return `${formatCenti(result.qtyCenti, locale)} × ${formatMoney(result.line.unitPriceCents ?? 0, symbol, locale)} = ${formatMoney(result.amountCents, symbol, locale)}`;
}

export function sourceLabel(result: LineResult): string {
  if (result.source === 'typed') return 'Quantity typed';
  if (result.source === 'measured') return 'From measurements';
  return `Quantity ${quantityBox(result.qtyCenti)}`;
}
