import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { EMPTY_TRUCK, mend } from './domain/truck.ts';
import { DEFAULT_SETTINGS, parseSettings, type AppSettings } from './domain/settings.ts';
import type { Truck } from './domain/types.ts';
import { createVault, type SetAside } from './domain/vault.ts';

const SETTINGS = 'hatchpar.settings.v1';
const DRAFT = 'hatchpar.closing.v1';
const vault = createVault({
  get: (k) => Storage.getItemSync(k),
  set: (k, v) => { Storage.setItemSync(k, v); },
  remove: (k) => { Storage.removeItemSync(k); },
  keys: () => Storage.getAllKeysSync(),
});

export interface Snapshot {
  readonly ready: boolean;
  /** Always what is saved: a change that cannot be written is refused, not shown. */
  readonly truck: Truck;
  readonly settings: AppSettings;
  readonly unreadable: number;
  /** Saved data exists but could not be read. Nothing is written until the owner starts over. */
  readonly blocked: boolean;
  /** Unreadable data was set aside and is still on disk. */
  readonly aside: boolean;
}

let snap: Snapshot = { ready: false, truck: EMPTY_TRUCK, settings: DEFAULT_SETTINGS, unreadable: 0, blocked: false, aside: false };
let demo = false;
const listeners = new Set<() => void>();
const emit = (next: Partial<Snapshot>): void => { snap = { ...snap, ...next }; for (const l of listeners) l(); };
export const getSnapshot = (): Snapshot => snap;

const readSettings = (): AppSettings => { try { return parseSettings(Storage.getItemSync(SETTINGS)); } catch { return DEFAULT_SETTINGS; } };

export function load(): void {
  if (snap.ready) return;
  read();
}

function read(): void {
  const { truck, lost, blocked, aside } = vault.load();
  emit({ ready: true, truck: mend(truck), settings: readSettings(), unreadable: lost, blocked, aside });
}

/** Saves, then shows. Returns false, changing nothing, when the device refused the write. */
export function setTruck(truck: Truck): boolean {
  if (demo) { emit({ truck }); return true; }
  if (!vault.save(truck)) return false;
  emit({ truck, unreadable: vault.lostCount() });
  return true;
}

export function setSettings(settings: AppSettings): void {
  emit({ settings });
  if (demo) return;
  // Preferences only: a failed write means the previous choice returns at the next launch.
  try { Storage.setItemSync(SETTINGS, JSON.stringify(settings)); } catch { /* see above */ }
}

/** A half-finished count, so a phone call or a killed app does not lose it. Best effort: it is a copy of what is on screen. */
export function saveDraft(raw: string | null): void {
  if (demo) return;
  try { if (raw === null) Storage.removeItemSync(DRAFT); else Storage.setItemSync(DRAFT, raw); } catch { /* the screen still holds it */ }
}
export const readDraft = (): string | null => { if (demo) return null; try { return Storage.getItemSync(DRAFT); } catch { return null; } };

/** Deletes everything the owner entered, readable or not. */
export function eraseTruck(): boolean {
  if (!demo && !vault.erase()) return false;
  saveDraft(null);
  emit({ truck: EMPTY_TRUCK, unreadable: 0, aside: false });
  return true;
}

/** Sets unreadable data aside (a copy stays on disk) so the app can be used again, or shows it if it can be read now. */
export function startOver(): SetAside {
  const result = vault.setAside();
  if (result !== 'failed') read();
  return result;
}

/** Screenshot builds only: shows sample data without reading or writing storage. */
export function showDemo(truck: Truck): void {
  demo = true;
  emit({ ready: true, truck, settings: { ...DEFAULT_SETTINGS, nudgeAsked: true } });
}

const subscribe = (l: () => void): (() => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useTruck = (): Snapshot => useSyncExternalStore(subscribe, getSnapshot);
