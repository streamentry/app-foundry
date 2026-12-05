/** The one place a line total is computed. Pure integer arithmetic through BigInt, rounded half-up once per line. */
import { MAX_MONEY_MINOR, mulDivRoundHalfUp, roundHalfUp } from './money.ts';
import type { EstimateLine } from './types.ts';

function raw(line: EstimateLine): number {
  switch (line.kind) {
    case 'labor':
      return mulDivRoundHalfUp(line.minutes, line.rateMinor, 60);
    case 'part':
      return roundHalfUp(BigInt(line.qtyHundredths) * BigInt(line.unitMinor) * BigInt(10_000 + line.markupBps), 1_000_000n);
    case 'fee':
    case 'sublet':
      return mulDivRoundHalfUp(line.qtyHundredths, line.unitMinor, 100);
  }
}

/**
 * Labor: round-half-up(minutes x rate per hour / 60). Part: qty x unit x (1 + markup), rounded once. Others: qty x unit.
 * A single line above 100,000,000.00 is refused so no total can leave the safe integer range.
 */
export function lineTotalMinor(line: EstimateLine): number {
  const total = raw(line);
  if (!Number.isSafeInteger(total) || total > MAX_MONEY_MINOR) throw new RangeError('That line total is too large');
  return total;
}
