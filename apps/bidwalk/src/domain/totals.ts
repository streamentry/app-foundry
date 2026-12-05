/**
 * Bid arithmetic. Every figure carries the formula that produced it so the owner can audit it by hand.
 * Rounding is half-up, applied once per line and once per percentage step, on integer cents.
 */
import { formatCurrency, formatMinor, formatQuantity, formatRatePercent, lineTotalMinor, mulDivRoundHalfUp } from './money.ts';
import type { Bid, Line, Room } from './types.ts';

export interface Figure {
  readonly label: string;
  readonly amountMinor: number;
  /** Plain text showing how the amount was worked out, e.g. "10% of 12,000.00 = 1,200.00". */
  readonly formula: string;
}

export interface BidTotals {
  readonly subtotal: Figure;
  readonly markup: Figure;
  readonly contingency: Figure;
  readonly tax: Figure;
  readonly total: Figure;
  /** Every figure in display order. Markup, contingency and tax are omitted when their rate is 0. */
  readonly figures: readonly Figure[];
}

export const lineTotal = (line: Line): number => lineTotalMinor(line.qtyHundredths, line.unitCostMinor);

export function lineFormula(line: Line): string {
  return `${formatQuantity(line.qtyHundredths)} × ${formatMinor(line.unitCostMinor)} = ${formatMinor(lineTotal(line))} (rounded half up to the cent)`;
}

export const roomSubtotal = (room: Room): number => room.lines.reduce((sum, l) => sum + lineTotal(l), 0);

export function roomFormula(room: Room): string {
  if (room.lines.length === 0) return 'No lines yet = 0.00';
  return `${room.lines.map((l) => formatMinor(lineTotal(l))).join(' + ')} = ${formatMinor(roomSubtotal(room))}`;
}

export const bidSubtotal = (bid: Pick<Bid, 'rooms'>): number => bid.rooms.reduce((sum, r) => sum + roomSubtotal(r), 0);

function step(label: string, base: number, bps: number, baseName: string): Figure {
  const amountMinor = mulDivRoundHalfUp(base, bps, 10_000);
  return {
    label, amountMinor,
    formula: `${formatMinor(base)} (${baseName}) × ${formatRatePercent(bps)}% = ${formatMinor(amountMinor)} (rounded half up)`,
  };
}

export function totalsOf(bid: Pick<Bid, 'rooms' | 'markupBps' | 'contingencyBps' | 'taxBps'>): BidTotals {
  const sub = bidSubtotal(bid);
  const subtotal: Figure = {
    label: 'Subtotal', amountMinor: sub,
    formula: `${bid.rooms.length} room${bid.rooms.length === 1 ? '' : 's'}: ${bid.rooms.map((r) => formatMinor(roomSubtotal(r))).join(' + ') || '0.00'} = ${formatMinor(sub)}`,
  };
  const markup = step('Markup', sub, bid.markupBps, 'subtotal');
  const afterMarkup = sub + markup.amountMinor;
  const contingency = step('Contingency', afterMarkup, bid.contingencyBps, 'subtotal + markup');
  const base = afterMarkup + contingency.amountMinor;
  const tax = step('Tax', base, bid.taxBps, 'subtotal + markup + contingency');
  const totalMinor = base + tax.amountMinor;
  const parts = [formatMinor(sub), bid.markupBps ? formatMinor(markup.amountMinor) : null, bid.contingencyBps ? formatMinor(contingency.amountMinor) : null, bid.taxBps ? formatMinor(tax.amountMinor) : null];
  const total: Figure = { label: 'Total', amountMinor: totalMinor, formula: `${parts.filter((p) => p !== null).join(' + ')} = ${formatMinor(totalMinor)}` };
  const figures = [subtotal, ...(bid.markupBps ? [markup] : []), ...(bid.contingencyBps ? [contingency] : []), ...(bid.taxBps ? [tax] : []), total];
  return { subtotal, markup, contingency, tax, total, figures };
}

export type AllowanceState = 'none' | 'open' | 'within' | 'over';

export interface AllowanceSummary {
  /** Sum of allowance amounts over allowance lines. */
  readonly allowanceMinor: number;
  /** Sum of the actual prices of the selections made so far. */
  readonly actualMinor: number;
  /** Sum of max(0, actual - allowance) over selected lines. Informational; it is not added to the bid total. */
  readonly overageMinor: number;
  /** Sum of max(0, allowance - actual) over selected lines, shown as a credit. */
  readonly creditMinor: number;
  readonly lineCount: number;
  readonly selectedCount: number;
  readonly state: AllowanceState;
}

export function allowanceSummary(lines: readonly Line[]): AllowanceSummary {
  let allowanceMinor = 0, actualMinor = 0, overageMinor = 0, creditMinor = 0, lineCount = 0, selectedCount = 0;
  for (const l of lines) {
    if (l.allowanceMinor === null) continue;
    lineCount += 1;
    allowanceMinor += l.allowanceMinor;
    if (!l.selection) continue;
    selectedCount += 1;
    actualMinor += l.selection.actualMinor;
    overageMinor += Math.max(0, l.selection.actualMinor - l.allowanceMinor);
    creditMinor += Math.max(0, l.allowanceMinor - l.selection.actualMinor);
  }
  const state: AllowanceState = lineCount === 0 ? 'none' : overageMinor > 0 ? 'over' : selectedCount === 0 ? 'open' : 'within';
  return { allowanceMinor, actualMinor, overageMinor, creditMinor, lineCount, selectedCount, state };
}

/** Share of the allowances used, 0 to 1, for the gauge bar. */
export function allowanceFraction(s: AllowanceSummary): number {
  if (s.allowanceMinor <= 0) return s.actualMinor > 0 ? 1 : 0;
  return Math.min(1, s.actualMinor / s.allowanceMinor);
}

/** A gauge label in words, so the state never rests on colour. */
export function allowanceLabel(s: AllowanceSummary, currency: string): string {
  const money = (n: number) => formatCurrency(n, currency);
  switch (s.state) {
    case 'none': return 'No allowances';
    case 'open': return `${money(s.allowanceMinor)} in allowances, none chosen yet`;
    case 'over': return `Over by ${money(s.overageMinor)}`;
    case 'within': return s.creditMinor > 0
      ? `${money(s.actualMinor)} of ${money(s.allowanceMinor)} used, ${money(s.creditMinor)} credit`
      : `${money(s.actualMinor)} of ${money(s.allowanceMinor)} used`;
  }
}

/** The label for one allowance line. */
export function lineAllowanceLabel(line: Line, currency: string): string {
  if (line.allowanceMinor === null) return '';
  return allowanceLabel(allowanceSummary([line]), currency);
}

/** Pure arithmetic for the overage formula shown on tap: max(0, actual - allowance). */
export function overageFormula(allowanceMinor: number, actualMinor: number): string {
  const over = Math.max(0, actualMinor - allowanceMinor);
  return `max(0, ${formatMinor(actualMinor)} actual − ${formatMinor(allowanceMinor)} allowance) = ${formatMinor(over)}`;
}

export interface BidSummary {
  readonly totals: BidTotals;
  readonly roomCount: number;
  /** A room is priced once it has at least one line. */
  readonly pricedRooms: number;
  readonly lineCount: number;
  readonly allowances: AllowanceSummary;
}

export function summarizeBid(bid: Bid): BidSummary {
  const lines = bid.rooms.flatMap((r) => r.lines);
  return {
    totals: totalsOf(bid), roomCount: bid.rooms.length, pricedRooms: bid.rooms.filter((r) => r.lines.length > 0).length,
    lineCount: lines.length, allowances: allowanceSummary(lines),
  };
}
