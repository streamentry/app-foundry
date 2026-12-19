import { CATEGORY_LABEL, formatMoney, type Currency, type Expense } from './domain.ts';
import { dayLabel } from './format.ts';

/** Screen-reader text after an expense is saved or updated, e.g. "Saved: Food, Lunch, $12.50, today". */
export function savedMessage(e: Expense, cur: Currency, today: string, edited: boolean): string {
  const when = dayLabel(e.day, today);
  const whenText = when === 'Today' || when === 'Yesterday' ? when.toLowerCase() : when;
  const parts = [CATEGORY_LABEL[e.category], ...(e.note ? [e.note] : []), formatMoney(e.minor, cur), whenText];
  return `${edited ? 'Updated' : 'Saved'}: ${parts.join(', ')}`;
}

/** Screen-reader text after one or more expenses are deleted. */
export function deletedMessage(count: number): string {
  return count === 1 ? 'Expense deleted' : `${String(count)} expenses deleted`;
}
