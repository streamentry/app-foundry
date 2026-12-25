import { mulDivRoundHalfUp } from './money.ts';
import type { Entry, ExpenseEntry } from './types.ts';

/** The other parent's share: round-half-up(amount x basis points / 10,000), computed once per expense. */
export function otherShareMinor(amountMinor: number, otherShareBps: number): number {
  return mulDivRoundHalfUp(amountMinor, otherShareBps, 10_000);
}

/** Your share is the remainder, so the two shares always add up to the amount. */
export function myShareMinor(amountMinor: number, otherShareBps: number): number {
  return amountMinor - otherShareMinor(amountMinor, otherShareBps);
}

export function isOpenExpense(e: Entry): e is ExpenseEntry {
  return e.kind === 'expense' && e.withdrawn === null && e.reimbursement !== 'SETTLED' && e.reimbursement !== 'WAIVED';
}

/** Positive when the other parent owes you for this expense, negative when you owe them, 0 once it is closed. */
export function balanceEffect(e: Entry): number {
  if (!isOpenExpense(e)) return 0;
  return e.paidBy === 'me' ? otherShareMinor(e.amountMinor, e.otherShareBps) : -myShareMinor(e.amountMinor, e.otherShareBps);
}

export interface Balance {
  /** Owed to you minus owed by you, across unsettled expenses. */
  readonly netMinor: number;
  readonly owedToMeMinor: number;
  readonly iOweMinor: number;
  /** The part of the unsettled amounts currently marked disputed (absolute value of each). */
  readonly disputedMinor: number;
  readonly openCount: number;
}

export function computeBalance(entries: readonly Entry[]): Balance {
  let owedToMe = 0;
  let iOwe = 0;
  let disputed = 0;
  let openCount = 0;
  for (const e of entries) {
    if (!isOpenExpense(e)) continue;
    const effect = balanceEffect(e);
    openCount += 1;
    if (effect >= 0) owedToMe += effect;
    else iOwe += -effect;
    if (e.reimbursement === 'DISPUTED') disputed += Math.abs(effect);
  }
  return { netMinor: owedToMe - iOwe, owedToMeMinor: owedToMe, iOweMinor: iOwe, disputedMinor: disputed, openCount };
}

export type ExpenseGroup = 'OWED' | 'REQUESTED' | 'DISPUTED' | 'CLOSED';

export interface ExpenseGroupTotal {
  readonly group: ExpenseGroup;
  readonly count: number;
  readonly amountMinor: number;
}

const EXPENSE_GROUP_ORDER: readonly ExpenseGroup[] = ['OWED', 'REQUESTED', 'DISPUTED', 'CLOSED'];

/** Settled and waived expenses are closed; every other reimbursement state maps to its own group. */
export function expenseGroup(e: ExpenseEntry): ExpenseGroup {
  switch (e.reimbursement) {
    case 'SETTLED':
    case 'WAIVED':
      return 'CLOSED';
    default:
      return e.reimbursement;
  }
}

/** Counts and sums live expenses (withdrawn ones excluded) per status group, in display order, omitting empty groups. */
export function expenseStatusGroups(entries: readonly Entry[]): ExpenseGroupTotal[] {
  const totals = new Map<ExpenseGroup, { count: number; amountMinor: number }>();
  for (const e of entries) {
    if (e.kind !== 'expense' || e.withdrawn !== null) continue;
    const group = expenseGroup(e);
    const prev = totals.get(group) ?? { count: 0, amountMinor: 0 };
    totals.set(group, { count: prev.count + 1, amountMinor: prev.amountMinor + e.amountMinor });
  }
  return EXPENSE_GROUP_ORDER.flatMap((group) => {
    const t = totals.get(group);
    return t ? [{ group, count: t.count, amountMinor: t.amountMinor }] : [];
  });
}

export type BalanceDirection = 'owedToMe' | 'iOwe' | 'even';

export function balanceDirection(netMinor: number): BalanceDirection {
  return netMinor > 0 ? 'owedToMe' : netMinor < 0 ? 'iOwe' : 'even';
}
