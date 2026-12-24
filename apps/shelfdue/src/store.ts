import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { createLedger } from './domain/ledger.ts';
import { defaultSettings, parseSettings, type AppSettings } from './domain/settings.ts';
import { EMPTY_SHOP } from './domain/shop.ts';
import type { Shop } from './domain/types.ts';
import { deviceRegion } from './region.ts';

const SETTINGS = 'shelfdue.settings.v1';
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
  readonly shop: Shop;
  readonly settings: AppSettings;
  /** Saved data exists but could not be read. Nothing is written until the owner starts empty. */
  readonly blocked: boolean;
  /** Unreadable data was set aside and is still on the device. */
  readonly aside: boolean;
  /** A section or product added a moment ago, for the screen below to select. */
  readonly added: Added | null;
}
export interface Added {
  readonly kind: 'section' | 'product';
  readonly id: string;
}

let snap: Snapshot = {
  ready: false,
  shop: EMPTY_SHOP,
  settings: defaultSettings(deviceRegion),
  blocked: false,
  aside: false,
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
  const { shop, blocked } = ledger.load();
  emit({ ready: true, shop, blocked, aside: ledger.hasAside(), settings: readSettings() });
}
export function load(): void {
  if (!snap.ready) read();
}

/** Saves, then shows. Returns false, changing nothing, when the device refused the write. */
export function setShop(shop: Shop): boolean {
  if (!demo && !ledger.save(shop)) return false;
  emit({ shop });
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

export const markAdded = (added: Added | null): void => emit({ added });

/** Deletes everything the owner entered, readable or not. */
export function eraseShop(): boolean {
  if (!demo && !ledger.erase()) return false;
  emit({ shop: EMPTY_SHOP, blocked: false, aside: false, added: null });
  return true;
}

/** Sets unreadable data aside (it stays on the device) so the app can be used again. */
export function startEmpty(): boolean {
  if (!ledger.setAside()) return false;
  read();
  return true;
}

/** Screenshot builds only: shows sample data without reading or writing storage. */
export function showDemo(shop: Shop): void {
  demo = true;
  emit({ ready: true, shop, settings: { ...defaultSettings(deviceRegion), nudgeAsked: true } });
}

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const useShop = (): Snapshot => useSyncExternalStore(subscribe, getSnapshot);
