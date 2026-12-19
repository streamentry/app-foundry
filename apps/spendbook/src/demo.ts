import { Platform, Settings as RNSettings } from 'react-native';
import { addDays, dayKey } from './dates.ts';
import { makeExpense, monthOf, type Category, type Expense, type Settings } from './domain';

/** Store-screenshot states. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

export function demoOn(): boolean {
  return DEMO_ENABLED && Platform.OS === 'ios' && RNSettings.get('SpendbookDemo') === 'on';
}

/** `-SpendbookDemoRoute add|settings` opens that screen. */
export function demoRoute(): string | null {
  if (!demoOn()) return null;
  const r: unknown = RNSettings.get('SpendbookDemoRoute');
  return r === 'add' ? '/add' : r === 'settings' ? '/settings' : null;
}

/** A believable month of spending, all inside the current month so the home screen is full. */
export function demoData(now = new Date()): { expenses: Expense[]; settings: Settings } {
  const today = dayKey(now);
  const month = monthOf(today);
  const day = (back: number) => { const d = addDays(today, -back); return monthOf(d) === month ? d : today; };
  const rows: [number, number, Category, string][] = [
    [0, 486, 'food', 'Coffee and bagel'], [0, 3249, 'shopping', 'Running socks'], [1, 5280, 'food', 'Groceries'], [1, 1250, 'transport', 'Metro top-up'],
    [2, 12000, 'bills', 'Phone plan'], [3, 2800, 'fun', 'Movie night'], [4, 4175, 'food', 'Dinner out'], [5, 6400, 'health', 'Pharmacy'],
    [6, 8900, 'home', 'Lamp and bulbs'], [7, 3900, 'food', 'Farmers market'], [9, 9500, 'bills', 'Internet'], [10, 2250, 'transport', 'Ride home'],
  ];
  const expenses = rows.map(([back, minor, cat, note], i) => makeExpense(`demo-${i}`, day(back), minor, cat, note));
  return { expenses, settings: { currency: 'USD', budget: 150000 } };
}
