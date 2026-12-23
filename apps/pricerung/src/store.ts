import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { EMPTY_BOOK } from './domain/book.ts';
import { DEFAULT_SETTINGS, currencyForTag, parseSettings, type AppSettings } from './domain/settings.ts';
import type { Book } from './domain/types.ts';
import { createVault, type SetAside } from './domain/vault.ts';

const SETTINGS = 'pricerung.settings.v1';
const vault = createVault({
  get: (k) => Storage.getItemSync(k),
  set: (k, v) => { Storage.setItemSync(k, v); },
  remove: (k) => { Storage.removeItemSync(k); },
  keys: () => Storage.getAllKeysSync(),
});

export interface Snapshot {
  readonly ready: boolean;
  /** Always what is saved: a change that cannot be written is refused, not shown. */
  readonly book: Book;
  /** Saved with the prices, so their meaning never depends on a preference. */
  readonly currency: string;
  readonly settings: AppSettings;
  readonly unreadable: number;
  /** Saved prices exist but could not be read. Nothing is written until the owner starts over. */
  readonly blocked: boolean;
  /** An unreadable book was set aside and is still on disk. */
  readonly aside: boolean;
}

let snap: Snapshot = { ready: false, book: EMPTY_BOOK, currency: 'USD', settings: DEFAULT_SETTINGS, unreadable: 0, blocked: false, aside: false };
let demo = false;
const listeners = new Set<() => void>();
const emit = (next: Partial<Snapshot>): void => { snap = { ...snap, ...next }; for (const l of listeners) l(); };
export const getSnapshot = (): Snapshot => snap;

const deviceTag = (): string => { try { return Intl.DateTimeFormat().resolvedOptions().locale; } catch { return ''; } };
const readSettings = (): AppSettings => { try { return parseSettings(Storage.getItemSync(SETTINGS)); } catch { return DEFAULT_SETTINGS; } };

export function load(): void {
  if (snap.ready) return;
  read();
}

function read(): void {
  const { book, currency, lost, blocked, aside } = vault.load();
  emit({ ready: true, book, currency: currency ?? currencyForTag(deviceTag()), settings: readSettings(), unreadable: lost, blocked, aside });
}

/** Saves, then shows. Returns false, changing nothing, when the device refused the write. */
export function setBook(book: Book, currency: string = snap.currency): boolean {
  if (demo) { emit({ book, currency }); return true; }
  if (!vault.save(book, currency)) return false;
  emit({ book, currency, unreadable: vault.lostCount() });
  return true;
}

export function setSettings(settings: AppSettings): void {
  emit({ settings });
  if (demo) return;
  // Preferences only: a failed write means the previous choice returns at the next launch.
  try { Storage.setItemSync(SETTINGS, JSON.stringify(settings)); } catch { /* see above */ }
}

/** Deletes every item, readable or not. */
export function eraseBook(): boolean {
  if (!demo && !vault.erase(snap.currency)) return false;
  emit({ book: EMPTY_BOOK, unreadable: 0, aside: false });
  return true;
}

/** Sets unreadable data aside (a copy stays on disk) so the book can be used again, or shows it if it can be read now. */
export function startOver(): SetAside {
  const result = vault.setAside(snap.currency);
  if (result !== 'failed') read();
  return result;
}

/** Screenshot builds only: shows sample data without reading or writing storage. */
export function showDemo(book: Book): void {
  demo = true;
  emit({ ready: true, book, currency: 'USD', settings: { ...DEFAULT_SETTINGS, nudgeAsked: true } });
}

const subscribe = (l: () => void): (() => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useBook = (): Snapshot => useSyncExternalStore(subscribe, getSnapshot);
