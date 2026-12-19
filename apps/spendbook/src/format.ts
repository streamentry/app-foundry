import type { IconName } from '@foundry/icons';
import type { Category } from './domain';

export const CATEGORY_ICON: Record<Category, IconName> = {
  food: 'feed', home: 'home', transport: 'travel', bills: 'receipt', health: 'medical', fun: 'puzzle', shopping: 'cart', other: 'tag',
};

/** "Today", "Yesterday", otherwise "Mon, 14 Dec" in the device's language. */
export function dayLabel(day: string, today: string): string {
  if (day === today) return 'Today';
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  const [ty = 0, tm = 1, td = 1] = today.split('-').map(Number);
  if (Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(y, m - 1, d)) / 86_400_000) === 1) return 'Yesterday';
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}
