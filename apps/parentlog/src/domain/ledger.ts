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

export type BalanceDirection = 'owedToMe' | 'iOwe' | 'even';

export function balanceDirection(netMinor: number): BalanceDirection {
  return netMinor > 0 ? 'owedToMe' : netMinor < 0 ? 'iOwe' : 'even';
}
