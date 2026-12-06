import type { Expense } from './types.ts';

/** Sum of the amounts in one calendar month (`YYYY-MM`). Exact integer cents. */
export function monthTotal(expenses: readonly Expense[], month: string): number {
  return expenses.filter((e) => e.date.startsWith(month)).reduce((sum, e) => sum + e.amountMinor, 0);
}

export function monthExpenses(expenses: readonly Expense[], month: string): readonly Expense[] {
  return expenses.filter((e) => e.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

export interface PayerTotal { readonly name: string; readonly totalMinor: number }

/** Totals per payer for the month. Names match ignoring case and spaces; no split rules are applied. Blank names group as an empty name. */
export function payerTotals(expenses: readonly Expense[], month: string): readonly PayerTotal[] {
  const byKey = new Map<string, PayerTotal>();
  for (const e of expenses) {
    if (!e.date.startsWith(month)) continue;
    const key = e.paidBy.trim().toLowerCase();
    const prev = byKey.get(key);
    byKey.set(key, { name: prev?.name ?? e.paidBy.trim(), totalMinor: (prev?.totalMinor ?? 0) + e.amountMinor });
  }
  return [...byKey.values()].sort((a, b) => b.totalMinor - a.totalMinor || a.name.localeCompare(b.name));
}

/** The months that hold expenses, newest first, always including `current`. */
export function monthsWithExpenses(expenses: readonly Expense[], current: string): readonly string[] {
  return [...new Set([current, ...expenses.map((e) => e.date.slice(0, 7))])].sort((a, b) => b.localeCompare(a));
}
