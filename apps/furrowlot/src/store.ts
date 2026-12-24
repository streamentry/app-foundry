import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { EMPTY_FARM } from './domain/farm.ts';
import { createLedger } from './domain/ledger.ts';
import { DEFAULT_SETTINGS, parseSettings, type AppSettings } from './domain/settings.ts';
import type { Farm } from './domain/types.ts';
import { deviceRegion } from './region.ts';

const SETTINGS = 'furrowlot.settings.v1';
const ledger = createLedger({
  get: (k) => Storage.getItemSync(k),
  set: (k, v) => {
    Storage.setItemSync(k, v);
  },
  remove: (k) => {
    Storage.removeItemSync(k);
  },
  keys: () => Storage.getAllKeysSync(),
});

export interface Snapshot {
  readonly ready: boolean;
  /** Always what is saved: a change that cannot be written is refused, not shown. */
  readonly farm: Farm;
  readonly settings: AppSettings;
  /** Saved data exists but could not be read. Nothing is written until the owner starts empty. */
  readonly blocked: boolean;
  /** Unreadable data was set aside and is still on the device. */
  readonly aside: boolean;
  /** The crate saved a moment ago, offered for undo. Not kept across launches. */
  readonly justSaved: string | null;
  /** A bed, crop, container or destination added a moment ago, for the screen below to select. */
  readonly added: Added | null;
}
export interface Added {
  readonly kind: 'bed' | 'crop' | 'container' | 'outlet';
  readonly id: string;
}

let snap: Snapshot = {
  ready: false,
  farm: EMPTY_FARM,
  settings: DEFAULT_SETTINGS,
  blocked: false,
  aside: false,
  justSaved: null,
  added: null,
};
let demo = false;
const listeners = new Set<() => void>();
const emit = (next: Partial<Snapshot>): void => {
  snap = { ...snap, ...next };
  for (const l of listeners) l();
};
export const getSnapshot = (): Snapshot => snap;

function readSettings(): AppSettings {
  try {
    return parseSettings(Storage.getItemSync(SETTINGS), deviceRegion);
  } catch {
    return parseSettings(null, deviceRegion);
  }
}

function read(): void {
  const { farm, blocked } = ledger.load();
  emit({
    ready: true,
    farm,
    blocked,
    aside: ledger.hasAside(),
    settings: readSettings(),
    justSaved: null,
  });
}
export function load(): void {
  if (!snap.ready) read();
}

/** Saves, then shows. Returns false, changing nothing, when the device refused the write. */
export function setFarm(farm: Farm): boolean {
  if (!demo && !ledger.save(farm)) return false;
  emit({ farm });
  return true;
}

export function setSettings(settings: AppSettings): void {
  emit({ settings });
  if (demo) return;
  try {
    Storage.setItemSync(SETTINGS, JSON.stringify(settings));
  } catch {
    // Preferences only: a failed write means the previous choice returns at the next launch.
  }
}

export const markSaved = (pickId: string | null): void => emit({ justSaved: pickId });
export const markAdded = (added: Added | null): void => emit({ added });

/** Deletes everything the owner entered, readable or not. */
export function eraseFarm(): boolean {
  if (!demo && !ledger.erase()) return false;
  emit({ farm: EMPTY_FARM, blocked: false, aside: false, justSaved: null, added: null });
  return true;
}

/** Sets unreadable data aside (it stays on the device) so the app can be used again. */
export function startEmpty(): boolean {
  if (!ledger.setAside()) return false;
  read();
  return true;
}

/** Screenshot builds only: shows sample data without reading or writing storage. */
export function showDemo(farm: Farm): void {
  demo = true;
  emit({ ready: true, farm, settings: { ...DEFAULT_SETTINGS, nudgeAsked: true } });
}

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const useFarm = (): Snapshot => useSyncExternalStore(subscribe, getSnapshot);
