import { addDays, type Day } from './days.ts';
import type { Book } from './types.ts';

export type Period = 'this_month' | 'last_month' | 'all_time';
export type Span = { readonly from: Day; readonly to: Day };

const firstOf = (day: Day): Day => `${day.slice(0, 7)}-01`;

/**
 * The days a statement covers. "All time" starts at the customer's first line that still counts. A period that runs
 * to today runs to the last stop when that is later, which happens when the phone's date has been moved back.
 */
export function span(period: Period, today: Day, book: Book, customerId: string): Span {
  const start = firstOf(today);
  if (period === 'last_month') {
    const end = addDays(start, -1);
    return { from: firstOf(end), to: end };
  }
  const days = book.entries
    .filter((e) => e.customerId === customerId && e.voidedAt === null)
    .map((e) => e.day)
    .sort();
  const last = days.at(-1) ?? today;
  const to = last > today ? last : today;
  if (period === 'this_month') return { from: start, to };
  const first = days[0] ?? today;
  return { from: first < today ? first : today, to };
}
