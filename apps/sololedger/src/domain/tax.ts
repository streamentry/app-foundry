import { mulDivRoundHalfUp, plainMinor } from './money.ts';
import type { Amounts, Entry } from './types.ts';

/**
 * One rounding per line, half-up.
 * includes: tax = round(gross x bps / (10,000 + bps)); net = gross - tax.
 * excludes: tax = round(net x bps / 10,000); gross = net + tax.
 */
export function lineAmounts(amountMinor: number, bps: number, mode: Entry['taxMode']): Amounts {
  if (mode === 'includes') {
    const taxMinor = mulDivRoundHalfUp(amountMinor, bps, 10_000 + bps);
    return { netMinor: amountMinor - taxMinor, taxMinor, grossMinor: amountMinor };
  }
  const taxMinor = mulDivRoundHalfUp(amountMinor, bps, 10_000);
  return { netMinor: amountMinor, taxMinor, grossMinor: amountMinor + taxMinor };
}

export const amountsOf = (e: Pick<Entry, 'amountMinor' | 'taxBps' | 'taxMode'>): Amounts => lineAmounts(e.amountMinor, e.taxBps, e.taxMode);

/** Gross with its sign: money in is positive, money out is negative. */
export function signedGrossMinor(e: Pick<Entry, 'amountMinor' | 'taxBps' | 'taxMode' | 'kind'>): number {
  const gross = amountsOf(e).grossMinor;
  return e.kind === 'income' ? gross : -gross;
}

/** The working shown for a line, with plain numbers: "tax = 120.00 x 2000 / 12000 = 20.00". */
export function taxFormula(e: Pick<Entry, 'amountMinor' | 'taxBps' | 'taxMode'>): string {
  const a = amountsOf(e);
  if (e.taxBps === 0) return 'No tax: net = gross';
  const base = plainMinor(e.amountMinor);
  return e.taxMode === 'includes'
    ? `tax = ${base} x ${e.taxBps} / ${10_000 + e.taxBps} = ${plainMinor(a.taxMinor)}, rounded half up`
    : `tax = ${base} x ${e.taxBps} / 10000 = ${plainMinor(a.taxMinor)}, rounded half up`;
}
