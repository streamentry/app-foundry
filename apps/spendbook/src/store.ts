import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { DEFAULT_SETTINGS, MAX_EXPENSES, parseExpenses, parseSettings, type Expense, type Settings } from './domain';

const EXPENSES_KEY = 'spendbook.expenses.v1';
const SETTINGS_KEY = 'spendbook.settings.v1';

interface State { ready: boolean; expenses: Expense[]; settings: Settings }
let state: State = { ready: false, expenses: [], settings: DEFAULT_SETTINGS };
const listeners = new Set<() => void>();

function set(next: Partial<State>): void {
  state = { ...state, ...next };
  for (const l of listeners) l();
}

function parse(raw: string | null): unknown {
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}

let loading: Promise<void> | null = null;
/** Loads saved data once. Unreadable saved data is left in storage untouched and the app starts empty. */
export function load(): Promise<void> {
  loading ??= Promise.all([Storage.getItem(EXPENSES_KEY), Storage.getItem(SETTINGS_KEY)])
    .then(([e, s]) => set({ ready: true, expenses: parseExpenses(parse(e)), settings: parseSettings(parse(s)) }))
    .catch(() => set({ ready: true }));
  return loading;
}

function saveExpenses(expenses: Expense[]): void {
  set({ expenses });
  void Storage.setItem(EXPENSES_KEY, JSON.stringify(expenses));
}

export const getExpenses = (): Expense[] => state.expenses;

/** Adds an expense. Returns false when the 20,000-entry limit is reached. */
export function addExpense(e: Expense): boolean {
  if (state.expenses.length >= MAX_EXPENSES) return false;
  saveExpenses([...state.expenses, e]);
  return true;
}

export function updateExpense(e: Expense): void {
  saveExpenses(state.expenses.map((x) => (x.id === e.id ? e : x)));
}

export function removeExpense(id: string): void {
  saveExpenses(state.expenses.filter((x) => x.id !== id));
}

export function updateSettings(change: Partial<Settings>): void {
  const settings = parseSettings({ ...state.settings, ...change });
  set({ settings });
  void Storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function clearAll(): void {
  set({ expenses: [] });
  void Storage.removeItem(EXPENSES_KEY);
}

/** Replaces in-memory state without writing (screenshot demo builds only). */
export function setDemo(expenses: Expense[], settings: Settings): void {
  set({ ready: true, expenses, settings });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state);
}
