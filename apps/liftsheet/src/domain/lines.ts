/**
 * Estimate line arithmetic and the decision state machine. Every total is an integer number of cents and is rounded
 * half-up once per line; tax is applied once per set of lines. Each line can show the formula that produced it.
 */
import { lineTotalMinor } from './calc.ts';
import { formatCurrency, formatMinutes, formatQuantity, formatRatePercent, taxMinor } from './money.ts';
import type { DecisionRecord, EstimateLine } from './types.ts';
import { makeLine, makeRecord } from './validate.ts';

export { lineTotalMinor };

/** The arithmetic behind a line, for display: "1:30 h x $120.00/h = $180.00". */
export function lineFormula(line: EstimateLine, currency: string, locale?: string): string {
  const m = (n: number) => formatCurrency(n, currency, locale);
  const total = m(lineTotalMinor(line));
  switch (line.kind) {
    case 'labor':
      return `${formatMinutes(line.minutes)} h × ${m(line.rateMinor)}/h = ${total}`;
    case 'part': {
      const markup = line.markupBps > 0 ? ` + ${formatRatePercent(line.markupBps)}%` : '';
      return `${formatQuantity(line.qtyHundredths)} × ${m(line.unitMinor)}${markup} = ${total}`;
    }
    case 'fee':
    case 'sublet':
      return line.qtyHundredths === 100
        ? `${m(line.unitMinor)} = ${total}`
        : `${formatQuantity(line.qtyHundredths)} × ${m(line.unitMinor)} = ${total}`;
  }
}

export interface Totals {
  readonly subtotal: number;
  readonly tax: number;
  readonly total: number;
  readonly count: number;
}

/** Subtotal of the lines, tax on that subtotal in basis points (rounded half-up once), and the total. */
export function totalsFor(lines: readonly EstimateLine[], taxBps: number): Totals {
  const subtotal = lines.reduce((sum, l) => sum + lineTotalMinor(l), 0);
  const tax = taxBps > 0 ? taxMinor(subtotal, taxBps) : 0;
  return { subtotal, tax, total: subtotal + tax, count: lines.length };
}

export interface EstimateTotals {
  /** Everything still on the table: awaiting a decision plus approved. */
  readonly quoted: Totals;
  readonly pending: Totals;
  readonly approved: Totals;
  readonly declined: Totals;
}

/** Each bucket carries its own tax, so the approved total and the declined total each stand alone. */
export function estimateTotals(lines: readonly EstimateLine[], taxBps: number): EstimateTotals {
  const by = (d: EstimateLine['decision']) => totalsFor(lines.filter((l) => l.decision === d), taxBps);
  const pending = by('pending');
  const approved = by('approved');
  // The headline total is the sum of the two figures shown beside it, so the three can never disagree by a cent.
  const quoted: Totals = {
    subtotal: pending.subtotal + approved.subtotal, tax: pending.tax + approved.tax,
    total: pending.total + approved.total, count: pending.count + approved.count,
  };
  return { quoted, pending, approved, declined: by('declined') };
}

/** PENDING to APPROVED or DECLINED, with a full decision record. Any other starting state is refused. */
export function decideLine(line: EstimateLine, decision: 'approved' | 'declined', record: DecisionRecord): EstimateLine {
  if (line.decision !== 'pending') throw new RangeError(`This line is already ${line.decision}. Reopen it to change the decision`);
  return makeLine({ ...line, decision, record: makeRecord(record) });
}

/** Back to PENDING, clearing the record. Only a decided line can be reopened. */
export function reopenLine(line: EstimateLine): EstimateLine {
  if (line.decision === 'pending') throw new RangeError('This line is already awaiting a decision');
  return makeLine({ ...line, decision: 'pending', record: null });
}

const EDITABLE: ReadonlyArray<keyof EstimateLine> = [
  'itemId', 'description', 'kind', 'minutes', 'rateMinor', 'qtyHundredths', 'unitMinor', 'markupBps',
];

/**
 * Checks one stored line against its replacement. A decided line cannot be edited, and a decision can only change
 * through {@link decideLine} or {@link reopenLine}: a pending line becomes decided with a record, or the reverse.
 */
export function assertValidLineUpdate(previous: EstimateLine, next: EstimateLine): void {
  if (previous.id !== next.id || previous.inspectionId !== next.inspectionId) throw new RangeError('A line cannot move to another inspection');
  const edited = EDITABLE.some((f) => previous[f] !== next[f]);
  if (previous.decision !== 'pending' && edited) throw new RangeError('A decided line is locked. Reopen it to edit');
  if (previous.decision !== next.decision) {
    const ok = previous.decision === 'pending' ? next.decision !== 'pending' && next.record !== null : next.decision === 'pending' && next.record === null;
    if (!ok) throw new RangeError('That decision change is not allowed');
  }
  if (previous.decision === next.decision && JSON.stringify(previous.record) !== JSON.stringify(next.record)) {
    throw new RangeError('A decision record cannot be edited');
  }
}
