import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { DEFAULT_SETTINGS, MAX_LOG, parseLog, parseSettings, type LogEntry, type Settings } from './domain';
import { classifyLog, needsBackup } from './safety';

const SETTINGS_KEY = 'stillbell.settings.v1';
const LOG_KEY = 'stillbell.log.v1';
const BACKUP_KEY = 'stillbell.log.unreadable.v1';

interface State { ready: boolean; settings: Settings; log: LogEntry[]; saveError: boolean }
let state: State = { ready: false, settings: DEFAULT_SETTINGS, log: [], saveError: false };
const listeners = new Set<() => void>();
/** True when the saved log could not be safely preserved; the log key is then never written this run. */
let logWriteBlocked = false;

function set(next: Partial<State>): void {
  state = { ...state, ...next };
  for (const l of listeners) l();
}

function parse(raw: string | null): unknown {
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}

/** Tracks a write without throwing. A success clears the error unless the log is blocked. */
function persist(p: Promise<unknown>): void {
  p.then(
    () => { if (state.saveError && !logWriteBlocked) set({ saveError: false }); },
    () => set({ saveError: true }),
  );
}

/**
 * Copies damaged saved text aside, never over an earlier copy: a second, different damage goes to its own
 * time-stamped key. Returns false when the copy cannot be confirmed, so log writes must stop.
 */
async function preserveUnsafeLog(raw: string): Promise<boolean> {
  try {
    const existing = await Storage.getItem(BACKUP_KEY);
    if (existing === raw) return true;
    const key = existing === null ? BACKUP_KEY : `${BACKUP_KEY}.${Date.now()}`;
    await Storage.setItem(key, raw);
    return (await Storage.getItem(key)) === raw;
  } catch {
    return false;
  }
}

let loading: Promise<void> | null = null;
/** Loads saved data once. Damaged log text is copied aside before the app may write the log again. */
export function load(): Promise<void> {
  loading ??= Promise.all([Storage.getItem(SETTINGS_KEY), Storage.getItem(LOG_KEY)])
    .then(async ([s, l]) => {
      let blocked = false;
      if (l !== null && needsBackup(classifyLog(l))) blocked = !(await preserveUnsafeLog(l));
      logWriteBlocked = blocked;
      set({ ready: true, settings: parseSettings(parse(s)), log: parseLog(parse(l)), saveError: blocked });
    })
    .catch(() => {
      // Nothing was read, so writing the log now would erase the history it holds.
      logWriteBlocked = true;
      set({ ready: true, saveError: true });
    });
  return loading;
}

export const getSettings = (): Settings => state.settings;

export function updateSettings(change: Partial<Settings>): void {
  const settings = parseSettings({ ...state.settings, ...change });
  set({ settings });
  persist(Storage.setItem(SETTINGS_KEY, JSON.stringify(settings)));
}

export function addEntry(entry: LogEntry): void {
  const log = [...state.log, entry].slice(-MAX_LOG);
  set({ log });
  if (!logWriteBlocked) persist(Storage.setItem(LOG_KEY, JSON.stringify(log)));
}

export function clearLog(): void {
  set({ log: [] });
  if (!logWriteBlocked) persist(Storage.removeItem(LOG_KEY));
}

/** Replaces in-memory state without writing (screenshot demo builds only). */
export function setDemo(settings: Settings, log: LogEntry[]): void {
  set({ ready: true, settings, log, saveError: false });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state);
}
