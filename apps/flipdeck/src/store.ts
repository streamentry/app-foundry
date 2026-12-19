import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { DEFAULT_NEW_PER_DAY, MAX_CARDS, MAX_DECKS, addStudyDay, parseDecks, type Card, type Deck } from './domain';
import { isDayKey } from './dates.ts';

const DECKS_KEY = 'flipdeck.decks.v1';
const SETTINGS_KEY = 'flipdeck.settings.v1';
const DAYS_KEY = 'flipdeck.days.v1';

export interface Settings { newPerDay: number }
const DEFAULT_SETTINGS: Settings = { newPerDay: DEFAULT_NEW_PER_DAY };

interface State { ready: boolean; decks: Deck[]; settings: Settings; days: string[] }
let state: State = { ready: false, decks: [], settings: DEFAULT_SETTINGS, days: [] };
const listeners = new Set<() => void>();

function set(next: Partial<State>): void {
  state = { ...state, ...next };
  for (const l of listeners) l();
}

export function parseSettings(raw: string | null): Settings {
  try {
    const x: unknown = raw ? JSON.parse(raw) : null;
    const n = typeof x === 'object' && x !== null ? (x as Partial<Settings>).newPerDay : undefined;
    if (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 50) return { newPerDay: n };
  } catch { /* defaults */ }
  return DEFAULT_SETTINGS;
}

let loading: Promise<void> | null = null;
/** Loads saved data once. Unreadable saved data is left in storage untouched and the app starts empty. */
export function load(): Promise<void> {
  loading ??= Promise.all([Storage.getItem(DECKS_KEY), Storage.getItem(SETTINGS_KEY), Storage.getItem(DAYS_KEY)])
    .then(([d, s, y]) => {
      let decks: Deck[] = [];
      let days: string[] = [];
      try { decks = d ? parseDecks(JSON.parse(d)) : []; } catch { decks = []; }
      try { const v: unknown = y ? JSON.parse(y) : []; days = Array.isArray(v) ? (v as unknown[]).filter((x): x is string => typeof x === 'string' && isDayKey(x)) : []; } catch { days = []; }
      set({ ready: true, decks, settings: parseSettings(s), days });
    })
    .catch(() => set({ ready: true }));
  return loading;
}

function saveDecks(decks: Deck[]): void {
  set({ decks });
  void Storage.setItem(DECKS_KEY, JSON.stringify(decks));
}

export const getDecks = (): Deck[] => state.decks;
export const totalCards = (decks: readonly Deck[] = state.decks): number => decks.reduce((n, d) => n + d.cards.length, 0);

export function addDeck(deck: Deck): boolean {
  if (state.decks.length >= MAX_DECKS) return false;
  saveDecks([...state.decks, deck]);
  return true;
}

export function renameDeck(id: string, name: string): void {
  saveDecks(state.decks.map((d) => (d.id === id ? { ...d, name } : d)));
}

export function removeDeck(id: string): void {
  saveDecks(state.decks.filter((d) => d.id !== id));
}

/** Adds cards to a deck. Returns how many were added (fewer than offered when the 2000-card limit is reached). */
export function addCards(deckId: string, cards: Card[]): number {
  const room = Math.max(0, MAX_CARDS - totalCards());
  const take = cards.slice(0, room);
  if (take.length) saveDecks(state.decks.map((d) => (d.id === deckId ? { ...d, cards: [...d.cards, ...take] } : d)));
  return take.length;
}

export function updateCard(cardId: string, change: (c: Card) => Card): void {
  saveDecks(state.decks.map((d) => (d.cards.some((c) => c.id === cardId) ? { ...d, cards: d.cards.map((c) => (c.id === cardId ? change(c) : c)) } : d)));
}

export function removeCard(cardId: string): void {
  saveDecks(state.decks.map((d) => ({ ...d, cards: d.cards.filter((c) => c.id !== cardId) })));
}

export function clearAll(): void {
  set({ decks: [], days: [] });
  void Storage.removeItem(DECKS_KEY);
  void Storage.removeItem(DAYS_KEY);
}

export function setNewPerDay(n: number): void {
  const settings = { newPerDay: Math.min(50, Math.max(0, n)) };
  set({ settings });
  void Storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function markStudied(today: string): void {
  const days = addStudyDay(state.days, today);
  set({ days });
  void Storage.setItem(DAYS_KEY, JSON.stringify(days));
}

/** Replaces in-memory state without writing (screenshot demo builds only). */
export function setDemo(decks: Deck[], days: string[]): void {
  set({ ready: true, decks, days });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state);
}
