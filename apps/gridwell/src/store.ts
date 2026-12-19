import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { DIFFICULTIES, restoreGame, type Game, type SolveRecord } from './domain';
import { recoveryPlan, UNREADABLE_SUFFIX } from './recovery';

const GAME_KEY = 'gridwell.game.v1';
const RECORDS_KEY = 'gridwell.records.v1';
const SETTINGS_KEY = 'gridwell.settings.v1';
const MAX_RECORDS = 500;

export interface Settings { showMistakes: boolean }
const DEFAULT_SETTINGS: Settings = { showMistakes: true };

interface State { ready: boolean; game: Game | null; records: SolveRecord[]; settings: Settings }
let state: State = { ready: false, game: null, records: [], settings: DEFAULT_SETTINGS };
const listeners = new Set<() => void>();

function set(next: Partial<State>): void {
  state = { ...state, ...next };
  for (const l of listeners) l();
}

export function parseRecords(raw: string | null): SolveRecord[] {
  if (!raw) return [];
  try {
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.filter((r): r is SolveRecord => {
      if (typeof r !== 'object' || r === null) return false;
      const x = r as Record<string, unknown>;
      return typeof x.seed === 'string' && typeof x.elapsedMs === 'number' && x.elapsedMs >= 0 &&
        typeof x.mistakes === 'number' && DIFFICULTIES.includes(x.difficulty as SolveRecord['difficulty']) &&
        typeof x.completedAt === 'string' && !Number.isNaN(Date.parse(x.completedAt));
    }).slice(0, MAX_RECORDS);
  } catch {
    return [];
  }
}

export function parseSettings(raw: string | null): Settings {
  try {
    const x: unknown = raw ? JSON.parse(raw) : null;
    if (typeof x === 'object' && x !== null && typeof (x as Settings).showMistakes === 'boolean') {
      return { showMistakes: (x as Settings).showMistakes };
    }
  } catch { /* fall through to defaults */ }
  return DEFAULT_SETTINGS;
}

let loading: Promise<void> | null = null;
/** Loads saved data once. An unreadable saved game is copied to the backup key (once, never replaced) before play starts fresh. */
export function load(): Promise<void> {
  loading ??= Promise.all([
    Storage.getItem(GAME_KEY),
    Storage.getItem(RECORDS_KEY),
    Storage.getItem(SETTINGS_KEY),
    Storage.getItem(GAME_KEY + UNREADABLE_SUFFIX),
  ])
    .then(([g, r, s, existingBackup]) => {
      let game: Game | null = null;
      try { game = g ? restoreGame(JSON.parse(g)) : null; } catch { game = null; }
      const plan = recoveryPlan(g, game !== null, existingBackup);
      if (plan.backup) void Storage.setItem(GAME_KEY + UNREADABLE_SUFFIX, plan.raw);
      set({ ready: true, game, records: parseRecords(r), settings: parseSettings(s) });
    })
    .catch(() => set({ ready: true }));
  return loading;
}

/** The latest game, read outside render (the clock tick). */
export function getGame(): Game | null {
  return state.game;
}

/** Updates the game; `persist: false` keeps a change in memory only (the clock tick, flushed by flushGame). */
export function saveGame(game: Game, persist = true): void {
  set({ game });
  if (persist) void Storage.setItem(GAME_KEY, JSON.stringify(game));
}

/** Writes the in-memory game (after clock ticks) to storage. */
export function flushGame(): void {
  if (state.game) void Storage.setItem(GAME_KEY, JSON.stringify(state.game));
}

export function addRecord(record: SolveRecord): void {
  const records = [record, ...state.records].slice(0, MAX_RECORDS);
  set({ records });
  void Storage.setItem(RECORDS_KEY, JSON.stringify(records));
}

export function clearRecords(): void {
  set({ records: [] });
  void Storage.removeItem(RECORDS_KEY);
}

export function updateSettings(patch: Partial<Settings>): void {
  const settings = { ...state.settings, ...patch };
  set({ settings });
  void Storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

/** Replaces in-memory state without writing (screenshot demo builds only). */
export function setDemo(game: Game, records: SolveRecord[]): void {
  set({ ready: true, game, records });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state);
}
