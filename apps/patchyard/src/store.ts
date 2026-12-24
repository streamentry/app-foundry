import { useSyncExternalStore } from 'react';
import { randomUUID } from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';
import type { System } from './core/measure.ts';
import type { Plan } from './core/plan.ts';
import {
  DEFAULT_SETTINGS,
  createSettingsFile,
  systemForTag,
  type Settings,
} from './core/settings.ts';
import { createShelf } from './core/shelf.ts';
import { demoPlans } from './demo.ts';

const SETTINGS = 'patchyard.settings.v1';
const DEMO = process.env.EXPO_PUBLIC_DEMO_SEED === '1';
const shelf = createShelf({
  keys: () => Storage.getAllKeysSync(),
  get: (k) => Storage.getItemSync(k),
  set: (k, v) => {
    Storage.setItemSync(k, v);
  },
  remove: (k) => {
    Storage.removeItemSync(k);
  },
});

const settingsFile = createSettingsFile({
  get: () => Storage.getItemSync(SETTINGS),
  set: (v) => {
    Storage.setItemSync(SETTINGS, v);
  },
});

export interface Snapshot {
  /** Always what is saved. A change that cannot be written is refused, not shown. */
  readonly plans: readonly Plan[];
  readonly unreadable: number;
  readonly blocked: boolean;
  readonly settings: Settings;
  /** False when saved settings are out of reach. Defaults are used and nothing is written over them. */
  readonly settingsReadable: boolean;
}

let snap: Snapshot = {
  plans: [],
  unreadable: 0,
  blocked: false,
  settings: DEFAULT_SETTINGS,
  settingsReadable: true,
};
let loaded = false;
const listeners = new Set<() => void>();
const show = (next: Partial<Snapshot>): void => {
  snap = { ...snap, ...next };
  for (const l of listeners) l();
};

export const isDemo = (): boolean => DEMO;
export const getSnapshot = (): Snapshot => snap;
export const newId = (): string => randomUUID();
export const planById = (id: string | undefined): Plan | undefined =>
  snap.plans.find((p) => p.id === id);

/** Storage is synchronous, so the first frame can already show the saved plans. */
export function load(): void {
  if (loaded) return;
  loaded = true;
  if (DEMO)
    show({ plans: demoPlans(Date.now()), settings: { ...DEFAULT_SETTINGS, nudgeAsked: true } });
  else reload();
}
export function reload(): void {
  const { settings, readable } = settingsFile.read();
  show({ ...shelf.open(), settings, settingsReadable: readable });
}

const newestFirst = (plans: readonly Plan[]): readonly Plan[] =>
  [...plans].sort((x, y) => y.updatedAt - x.updatedAt);

export function savePlan(plan: Plan): boolean {
  if (!DEMO && !shelf.put(plan)) return false;
  show({ plans: newestFirst([...snap.plans.filter((p) => p.id !== plan.id), plan]) });
  return true;
}

export function deletePlan(id: string): boolean {
  if (!DEMO && !shelf.remove(id)) return false;
  show({ plans: snap.plans.filter((p) => p.id !== id) });
  return true;
}

export function addPlans(plans: readonly Plan[]): boolean {
  if (!DEMO && !shelf.addAll(plans)) return false;
  show({ plans: newestFirst([...snap.plans, ...plans]) });
  return true;
}

/** Deletes every plan, including those that cannot be read. Afterwards the screen shows what is really left. */
export function deleteAll(): boolean {
  if (DEMO) {
    show({ plans: [] });
    return true;
  }
  const ok = shelf.clear();
  reload();
  return ok;
}

export function saveSettings(change: Partial<Settings>): void {
  show({ settings: { ...snap.settings, ...change } });
  if (DEMO) return;
  // Preferences only: if the write fails, the earlier choice is back at the next launch.
  settingsFile.write(snap.settings);
}

const deviceTag = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return '';
  }
};
export const systemOf = (settings: Settings): System =>
  settings.system ?? systemForTag(deviceTag());

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const useStore = (): Snapshot => useSyncExternalStore(subscribe, getSnapshot);
