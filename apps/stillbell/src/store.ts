import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { DEFAULT_SETTINGS, MAX_LOG, parseLog, parseSettings, type LogEntry, type Settings } from './domain';

const SETTINGS_KEY = 'stillbell.settings.v1';
const LOG_KEY = 'stillbell.log.v1';

interface State { ready: boolean; settings: Settings; log: LogEntry[] }
let state: State = { ready: false, settings: DEFAULT_SETTINGS, log: [] };
const listeners = new Set<() => void>();

function set(next: Partial<State>): void {
  state = { ...state, ...next };
  for (const l of listeners) l();
}

function parse(raw: string | null): unknown {
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}

let loading: Promise<void> | null = null;
/** Loads saved data once. Unreadable data is left in storage untouched and the app starts with defaults. */
export function load(): Promise<void> {
  loading ??= Promise.all([Storage.getItem(SETTINGS_KEY), Storage.getItem(LOG_KEY)])
    .then(([s, l]) => set({ ready: true, settings: parseSettings(parse(s)), log: parseLog(parse(l)) }))
    .catch(() => set({ ready: true }));
  return loading;
}

export const getSettings = (): Settings => state.settings;

export function updateSettings(change: Partial<Settings>): void {
  const settings = parseSettings({ ...state.settings, ...change });
  set({ settings });
  void Storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function addEntry(entry: LogEntry): void {
  const log = [...state.log, entry].slice(-MAX_LOG);
  set({ log });
  void Storage.setItem(LOG_KEY, JSON.stringify(log));
}

export function clearLog(): void {
  set({ log: [] });
  void Storage.removeItem(LOG_KEY);
}

/** Replaces in-memory state without writing (screenshot demo builds only). */
export function setDemo(settings: Settings, log: LogEntry[]): void {
  set({ ready: true, settings, log });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state);
}
