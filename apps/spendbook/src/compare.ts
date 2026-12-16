import { daysInMonth, formatMoney, inMonth, monthLabel, monthOf, shiftMonth, total, type Currency, type Expense } from './domain.ts';

export interface MonthCompare {
  previousMonth: string;
  previous: number;
  current: number;
  delta: number;
  direction: 'more' | 'less' | 'same';
  /** Day of month both totals were cut at, when the month is still in progress; null for whole months. */
  throughDay: number | null;
}

const dayOf = (e: Expense): number => Number(e.day.slice(8, 10));
const spentThrough = (list: readonly Expense[], month: string, through: number): number => total(inMonth(list, month).filter((e) => dayOf(e) <= through));

/**
 * This month against last month. For the current month both sides stop at today's day of month
 * (clamped to the length of last month) so the comparison is fair; past months compare whole months.
 * Returns null when last month has no expenses or the month is in the future.
 */
export function compareMonths(list: readonly Expense[], month: string, today: string): MonthCompare | null {
  const todayMonth = monthOf(today);
  if (month > todayMonth) return null;
  const previousMonth = shiftMonth(month, -1);
  if (!inMonth(list, previousMonth).length) return null;

  const throughDay = month === todayMonth ? Number(today.slice(8, 10)) : null;
  const current = throughDay === null ? total(inMonth(list, month)) : spentThrough(list, month, throughDay);
  const previous = spentThrough(list, previousMonth, throughDay === null ? 31 : Math.min(throughDay, daysInMonth(previousMonth)));
  const delta = current - previous;
  const direction = delta > 0 ? 'more' : delta < 0 ? 'less' : 'same';
  return { previousMonth, previous, current, delta, direction, throughDay };
}

/** "$42.10 more than November by day 16", "Same as November". */
export function compareText(c: MonthCompare, cur: Currency): string {
  const name = monthLabel(c.previousMonth).split(' ')[0] ?? '';
  const base = c.direction === 'more' ? `${formatMoney(c.delta, cur)} more than ${name}`
    : c.direction === 'less' ? `${formatMoney(-c.delta, cur)} less than ${name}`
      : `Same as ${name}`;
  return c.throughDay === null ? base : `${base} by day ${c.throughDay}`;
}
