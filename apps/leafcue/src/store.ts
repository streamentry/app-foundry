import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { MAX_PLANTS, parsePlants, type Plant } from './domain';

const PLANTS_KEY = 'leafcue.plants.v1';
const SETTINGS_KEY = 'leafcue.settings.v1';

export interface Settings {
  /** Local reminders on or off. Turning on asks the OS for permission first. */
  reminders: boolean;
  /** Hour of day (0-23) reminders arrive. */
  hour: number;
}
export const DEFAULT_SETTINGS: Settings = { reminders: false, hour: 9 };

interface State { ready: boolean; plants: Plant[]; settings: Settings }
let state: State = { ready: false, plants: [], settings: DEFAULT_SETTINGS };
const listeners = new Set<() => void>();

function set(next: Partial<State>): void {
  state = { ...state, ...next };
  for (const l of listeners) l();
}

export function parseSettings(raw: string | null): Settings {
  try {
    const x: unknown = raw ? JSON.parse(raw) : null;
    if (typeof x === 'object' && x !== null) {
      const s = x as Partial<Settings>;
      return {
        reminders: s.reminders === true,
        hour: typeof s.hour === 'number' && Number.isInteger(s.hour) && s.hour >= 0 && s.hour <= 23 ? s.hour : DEFAULT_SETTINGS.hour,
      };
    }
  } catch { /* fall through to defaults */ }
  return DEFAULT_SETTINGS;
}

let loading: Promise<void> | null = null;
/** Loads saved data once. Unreadable saved data is left in storage untouched and the app starts empty. */
export function load(): Promise<void> {
  loading ??= Promise.all([Storage.getItem(PLANTS_KEY), Storage.getItem(SETTINGS_KEY)])
    .then(([p, s]) => {
      let plants: Plant[] = [];
      try { plants = p ? parsePlants(JSON.parse(p)) : []; } catch { plants = []; }
      set({ ready: true, plants, settings: parseSettings(s) });
    })
    .catch(() => set({ ready: true }));
  return loading;
}

function persistPlants(plants: Plant[]): void {
  set({ plants });
  void Storage.setItem(PLANTS_KEY, JSON.stringify(plants));
}

export function getPlants(): Plant[] {
  return state.plants;
}

export function getSettings(): Settings {
  return state.settings;
}

/** Adds a plant. Returns false when the 200-plant limit is reached. */
export function addPlant(plant: Plant): boolean {
  if (state.plants.length >= MAX_PLANTS) return false;
  persistPlants([...state.plants, plant]);
  return true;
}

/** Call only after the user confirmed the replacement. */
export function replacePlants(plants: Plant[]): void {
  persistPlants([...plants]);
}

export function updatePlant(id: string, change: (p: Plant) => Plant): void {
  persistPlants(state.plants.map((p) => (p.id === id ? change(p) : p)));
}

export function removePlant(id: string): void {
  persistPlants(state.plants.filter((p) => p.id !== id));
}

export function clearPlants(): void {
  set({ plants: [] });
  void Storage.removeItem(PLANTS_KEY);
}

export function updateSettings(patch: Partial<Settings>): void {
  const settings = { ...state.settings, ...patch };
  set({ settings });
  void Storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

/** Replaces in-memory state without writing (screenshot demo builds only). */
export function setDemo(plants: Plant[]): void {
  set({ ready: true, plants });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state);
}
