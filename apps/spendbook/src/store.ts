import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { DEFAULT_SETTINGS, MAX_EXPENSES, parseExpenses, parseSettings, type Expense, type Settings } from './domain';
import { UNDO_MS, restoreRemoved } from './undo';

const EXPENSES_KEY = 'spendbook.expenses.v1';
const SETTINGS_KEY = 'spendbook.settings.v1';

/** The last delete, kept so it can be undone for UNDO_MS. */
export interface UndoState { snapshot: Expense[]; removedIds: string[]; count: number; at: number }
interface State { ready: boolean; expenses: Expense[]; settings: Settings; undo: UndoState | null }
let state: State = { ready: false, expenses: [], settings: DEFAULT_SETTINGS, undo: null };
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

function saveExpenses(expenses: Expense[], extra: Partial<State> = {}): void {
  set({ expenses, ...extra });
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
  const previous = state.expenses;
  if (!previous.some((x) => x.id === id)) return;
  saveExpenses(previous.filter((x) => x.id !== id), { undo: { snapshot: previous, removedIds: [id], count: 1, at: Date.now() } });
}

/** Restores the last delete if it is still within UNDO_MS. Returns false when there is nothing to undo. */
export function undoRemove(): boolean {
  const u = state.undo;
  if (!u) return false;
  if (Date.now() - u.at > UNDO_MS) { set({ undo: null }); return false; }
  saveExpenses(restoreRemoved(state.expenses, u.snapshot, new Set(u.removedIds)), { undo: null });
  return true;
}

export function dismissUndo(): void {
  set({ undo: null });
}

export function updateSettings(change: Partial<Settings>): void {
  const settings = parseSettings({ ...state.settings, ...change });
  // A pending undo holds amounts in the old currency: never restore them under a new one.
  set(settings.currency === state.settings.currency ? { settings } : { settings, undo: null });
  void Storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function clearAll(): void {
  const previous = state.expenses;
  const undo = previous.length ? { snapshot: previous, removedIds: previous.map((x) => x.id), count: previous.length, at: Date.now() } : state.undo;
  set({ expenses: [], undo });
  void Storage.removeItem(EXPENSES_KEY);
}

/** Replaces in-memory state without writing (screenshot demo builds only). */
export function setDemo(expenses: Expense[], settings: Settings): void {
  set({ ready: true, expenses, settings, undo: null });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state);
}
