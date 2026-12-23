import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import {
  getPreference, latestReadings, listActions, listItems, listUnits, recentInitials, saveItems, saveReading, saveTick, saveUnits, setPreference, ticksBetween,
} from '../data/repository.ts';
import { seedDemoIfEmpty } from '../demo/seed.ts';
import { buildBoard, countStatuses, type BoardCounts, type UnitRow } from '../domain/board.ts';
import type { ChecklistItem, ChecklistTick } from '../domain/checklist.ts';
import type { ActionOption } from '../domain/corrective.ts';
import { dateKey, type DateKey } from '../domain/dates.ts';
import type { Reading } from '../domain/readings.ts';
import { scaleForRegion, type TempScale } from '../domain/temperature.ts';
import { cleanInitials, cleanText, MAX_NAME } from '../domain/text.ts';
import type { HoldUnit } from '../domain/units.ts';
import { parseReminderSettings, type ReminderSettings } from '../domain/reminderSettings.ts';
import { errorText, region, t } from '../i18n';
import { syncReminders } from '../services/plannedReminders.ts';

const MINUTE = 60_000;
const PREF_SCALE = 'scale';
const PREF_INITIALS = 'initials';
const PREF_KITCHEN = 'kitchen';
const PREF_REMINDERS = 'reminders';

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
  /** Initials used on recent readings, most recent first. */
  readonly staff: readonly string[];
  /** Name printed on reports; empty until set. */
  readonly kitchen: string;
  readonly reminders: ReminderSettings;
  /** False until reminders have been switched on or declined once. */
  readonly remindersAsked: boolean;
  /** Current time, refreshed on app focus and every minute while the app is active. */
  readonly now: number;
  readonly today: DateKey;
  refresh: () => Promise<void>;
  setScale: (scale: TempScale) => Promise<void>;
  setInitials: (initials: string) => Promise<void>;
  setKitchen: (name: string) => Promise<void>;
  setReminders: (settings: ReminderSettings) => Promise<void>;
}

const HoldContext = createContext<Hold | null>(null);

interface Loaded {
  readonly units: HoldUnit[];
  readonly actions: ActionOption[];
  readonly items: ChecklistItem[];
  readonly ticks: ChecklistTick[];
  readonly latest: Map<string, Reading>;
  readonly savedScale: TempScale | null;
  readonly initials: string;
  readonly staff: string[];
  readonly kitchen: string;
  readonly reminders: ReminderSettings;
  readonly remindersAsked: boolean;
}

async function loadAll(today: DateKey): Promise<Loaded> {
  const [units, actions, items, ticks, latest, staff, scale, initials, kitchen, reminders] = await Promise.all([
    listUnits(), listActions(), listItems(), ticksBetween(today, today), latestReadings(), recentInitials(),
    getPreference(PREF_SCALE), getPreference(PREF_INITIALS), getPreference(PREF_KITCHEN), getPreference(PREF_REMINDERS),
  ]);
  return {
    units, actions, items, ticks, latest, staff,
    savedScale: scale === 'C' || scale === 'F' ? scale : null,
    initials: initials ?? '',
    kitchen: kitchen ?? '',
    reminders: parseReminderSettings(reminders),
    remindersAsked: reminders !== null,
  };
}

const EMPTY: Loaded = {
  units: [], actions: [], items: [], ticks: [], latest: new Map(), staff: [], savedScale: null, initials: '', kitchen: '',
  reminders: parseReminderSettings(null), remindersAsked: true,
};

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const refresh = useCallback(async () => {
    try {
      if (process.env.EXPO_PUBLIC_DEMO_SEED === '1') {
        await seedDemoIfEmpty({ listUnits, saveUnits, saveReading, saveItems, saveTick, setPreference }, t, new Date(), scaleForRegion(region));
      }
      const loaded = await loadAll(dateKey(new Date()));
      setData(loaded);
      setError(null);
      void syncReminders(loaded);
    } catch (e: unknown) {
      setError(errorText(e, 'err.openRecords'));
    } finally {
      setLoading(false);
      setNow(Date.now());
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useClock(refresh, setNow);

  const setScale = useCallback(async (savedScale: TempScale) => {
    setData((d) => ({ ...d, savedScale }));
    await setPreference(PREF_SCALE, savedScale);
  }, []);

  const setInitials = useCallback(async (value: string) => {
    const initials = cleanInitials(value);
    setData((d) => ({ ...d, initials }));
    await setPreference(PREF_INITIALS, initials);
  }, []);

  const setKitchen = useCallback(async (value: string) => {
    const kitchen = cleanText(value, MAX_NAME, 'noun.kitchen');
    setData((d) => ({ ...d, kitchen }));
    await setPreference(PREF_KITCHEN, kitchen);
  }, []);

  const setReminders = useCallback(async (reminders: ReminderSettings) => {
    setData((d) => ({ ...d, reminders, remindersAsked: true }));
    await setPreference(PREF_REMINDERS, JSON.stringify(reminders));
    await refresh();
  }, [refresh]);

  const value = useMemo<Hold>(() => {
    const { savedScale, ...records } = data;
    const board = buildBoard(records.units, records.latest, now);
    return {
      loading, error, ...records, board, counts: countStatuses(board), scale: savedScale ?? scaleForRegion(region), now,
      today: dateKey(new Date(now)), refresh, setScale, setInitials, setKitchen, setReminders,
    };
  }, [loading, error, data, now, refresh, setScale, setInitials, setKitchen, setReminders]);

  return <HoldContext.Provider value={value}>{children}</HoldContext.Provider>;
}

export function useHold(): Hold {
  const value = useContext(HoldContext);
  if (!value) throw new Error('useHold must be used inside AppStateProvider');
  return value;
}
