import type { DateKey } from './dates.ts';
import { quarterEnd, quarterStartFor, quarterStatus } from './quarters.ts';
import { amountsOf, signedGrossMinor } from './tax.ts';
import type { Entry, QuarterEvent, QuarterTotals } from './types.ts';

export const EMPTY_TOTALS: QuarterTotals = {
  incomeNetMinor: 0, expenseNetMinor: 0, taxCollectedMinor: 0, taxPaidMinor: 0, taxPositionMinor: 0, profitBeforeTaxMinor: 0, activeCount: 0, voidCount: 0,
};

/** Totals for the quarter starting on `start`. Void entries are counted but never summed. */
export function quarterTotals(entries: readonly Entry[], start: DateKey): QuarterTotals {
  const end = quarterEnd(start);
  let incomeNet = 0;
  let expenseNet = 0;
  let collected = 0;
  let paid = 0;
  let active = 0;
  let voided = 0;
  for (const e of entries) {
    if (e.date < start || e.date > end) continue;
    if (e.status === 'void') { voided += 1; continue; }
    const a = amountsOf(e);
    active += 1;
    if (e.kind === 'income') { incomeNet += a.netMinor; collected += a.taxMinor; } else { expenseNet += a.netMinor; paid += a.taxMinor; }
  }
  return {
    incomeNetMinor: incomeNet, expenseNetMinor: expenseNet, taxCollectedMinor: collected, taxPaidMinor: paid,
    taxPositionMinor: collected - paid, profitBeforeTaxMinor: incomeNet - expenseNet, activeCount: active, voidCount: voided,
  };
}

export type PositionLean = 'collected' | 'paid' | 'even';

/** Which way the tax position leans: collected more than paid, paid more than collected, or equal. Words only, never advice. */
export function positionLean(positionMinor: number): PositionLean {
  if (positionMinor > 0) return 'collected';
  if (positionMinor < 0) return 'paid';
  return 'even';
}

export const LEAN_WORDS: Readonly<Record<PositionLean, string>> = {
  collected: 'Collected more than paid',
  paid: 'Paid more than collected',
  even: 'Collected equals paid',
};

export type TapeItem =
  | { readonly type: 'entry'; readonly key: string; readonly entry: Entry; /** Running balance after this line; unchanged by a void line. */ readonly balanceMinor: number }
  | { readonly type: 'tear'; readonly key: string; readonly start: DateKey; readonly totals: QuarterTotals; readonly closed: boolean };

/** Entries in tape order: oldest first, so the newest line is at the bottom. */
export function sortForTape(entries: readonly Entry[]): readonly Entry[] {
  return [...entries].sort((a, b) => (a.date === b.date ? a.number - b.number : a.date < b.date ? -1 : 1));
}

/**
 * The tape: every entry with its running balance (sum of signed gross), and a tear line carrying the subtotals after
 * the last entry of each quarter other than the current one.
 */
export function buildTape(entries: readonly Entry[], fiscalStartMonth: number, currentStart: DateKey, events: readonly QuarterEvent[]): readonly TapeItem[] {
  const sorted = sortForTape(entries);
  const items: TapeItem[] = [];
  let balance = 0;
  let group: Entry[] = [];
  let groupStart: DateKey | null = null;
  const flush = (): void => {
    if (groupStart === null || groupStart === currentStart) return;
    items.push({
      type: 'tear', key: `tear-${groupStart}`, start: groupStart, totals: quarterTotals(group, groupStart),
      closed: quarterStatus(events, groupStart) === 'closed',
    });
  };
  for (const entry of sorted) {
    const start = quarterStartFor(entry.date, fiscalStartMonth);
    if (start !== groupStart) { flush(); group = []; groupStart = start; }
    group.push(entry);
    if (entry.status === 'active') balance += signedGrossMinor(entry);
    items.push({ type: 'entry', key: entry.id, entry, balanceMinor: balance });
  }
  flush();
  return items;
}

/** Every quarter start that holds at least one entry, newest first, plus the current one. */
export function quarterStartsWithEntries(entries: readonly Entry[], fiscalStartMonth: number, currentStart: DateKey): readonly DateKey[] {
  const set = new Set<DateKey>([currentStart]);
  for (const e of entries) set.add(quarterStartFor(e.date, fiscalStartMonth));
  return [...set].sort().reverse();
}
