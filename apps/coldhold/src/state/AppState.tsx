import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import {
  getPreference, latestReadings, listActions, listItems, listUnits, setPreference, ticksBetween,
} from '../data/repository.ts';
import { buildBoard, countStatuses, type BoardCounts, type UnitRow } from '../domain/board.ts';
import type { ChecklistItem, ChecklistTick } from '../domain/checklist.ts';
import type { ActionOption } from '../domain/corrective.ts';
import { dateKey, type DateKey } from '../domain/dates.ts';
import type { Reading } from '../domain/readings.ts';
import type { TempScale } from '../domain/temperature.ts';
import { cleanInitials } from '../domain/text.ts';
import type { HoldUnit } from '../domain/units.ts';

const MINUTE = 60_000;
const PREF_SCALE = 'scale';
const PREF_INITIALS = 'initials';
/** Regions that read temperatures in °F by default; everyone else starts in °C. The owner can switch in Settings. */
const FAHRENHEIT_REGIONS = new Set(['US', 'LR', 'BS', 'BZ', 'KY', 'PW']);

function defaultScale(): TempScale {
  try {
    const region = new Intl.NumberFormat().resolvedOptions().locale.split('-').pop()?.toUpperCase() ?? '';
    return FAHRENHEIT_REGIONS.has(region) ? 'F' : 'C';
  } catch {
    return 'C';
  }
}

interface Hold {
  readonly loading: boolean;
  readonly error: string | null;
  readonly units: readonly HoldUnit[];
  readonly actions: readonly ActionOption[];
  readonly items: readonly ChecklistItem[];
  /** Checklist ticks for today's local date only. */
  readonly ticks: readonly ChecklistTick[];
  readonly latest: ReadonlyMap<string, Reading>;
  readonly board: readonly UnitRow[];
  readonly counts: BoardCounts;
  readonly scale: TempScale;
  readonly initials: string;
  /** Current time, refreshed on app focus and every minute while the app is active. */
  readonly now: number;
  readonly today: DateKey;
  refresh: () => Promise<void>;
  setScale: (scale: TempScale) => Promise<void>;
  setInitials: (initials: string) => Promise<void>;
}

const HoldContext = createContext<Hold | null>(null);

interface Loaded {
  readonly units: HoldUnit[];
  readonly actions: ActionOption[];
  readonly items: ChecklistItem[];
  readonly ticks: ChecklistTick[];
  readonly latest: Map<string, Reading>;
  readonly scale: TempScale | null;
  readonly initials: string;
}

async function loadAll(today: DateKey): Promise<Loaded> {
  const [units, actions, items, ticks, latest, savedScale, savedInitials] = await Promise.all([
    listUnits(), listActions(), listItems(), ticksBetween(today, today), latestReadings(),
    getPreference(PREF_SCALE), getPreference(PREF_INITIALS),
  ]);
  return { units, actions, items, ticks, latest, scale: savedScale === 'C' || savedScale === 'F' ? savedScale : null, initials: savedInitials ?? '' };
}

const EMPTY: Loaded = { units: [], actions: [], items: [], ticks: [], latest: new Map(), scale: null, initials: '' };

/** Refreshes on app focus and ticks once a minute while the app is active, so DUE NOW appears without a restart. */
function useClock(refresh: () => Promise<void>, setNow: (ms: number) => void): void {
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    const stop = () => { if (timer) clearInterval(timer); timer = null; };
    const start = () => { stop(); timer = setInterval(() => setNow(Date.now()), MINUTE); };
    if (RNAppState.currentState === 'active') start();
    const sub = RNAppState.addEventListener('change', (state) => {
      if (state === 'active') { setNow(Date.now()); void refresh(); start(); } else stop();
    });
    return () => { stop(); sub.remove(); };
  }, [refresh, setNow]);
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Loaded>(EMPTY);
  const [scale, setScaleState] = useState<TempScale>(defaultScale);
  const [initials, setInitialsState] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const refresh = useCallback(async () => {
    try {
      const loaded = await loadAll(dateKey(new Date()));
      setData(loaded);
      if (loaded.scale) setScaleState(loaded.scale);
      setInitialsState(loaded.initials);
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Your records could not be opened.');
    } finally {
      setLoading(false);
      setNow(Date.now());
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useClock(refresh, setNow);

  const setScale = useCallback(async (next: TempScale) => {
    setScaleState(next);
    await setPreference(PREF_SCALE, next);
  }, []);

  const setInitials = useCallback(async (value: string) => {
    const clean = cleanInitials(value);
    setInitialsState(clean);
    await setPreference(PREF_INITIALS, clean);
  }, []);

  const value = useMemo<Hold>(() => {
    const board = buildBoard(data.units, data.latest, now);
    return {
      loading, error, ...data, board, counts: countStatuses(board), scale, initials, now,
      today: dateKey(new Date(now)), refresh, setScale, setInitials,
    };
  }, [loading, error, data, scale, initials, now, refresh, setScale, setInitials]);

  return <HoldContext.Provider value={value}>{children}</HoldContext.Provider>;
}

export function useHold(): Hold {
  const value = useContext(HoldContext);
  if (!value) throw new Error('useHold must be used inside AppStateProvider');
  return value;
}
