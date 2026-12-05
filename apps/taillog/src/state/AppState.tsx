import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import {
  getPreference, listAircraft, listEntries, listItems, listReadings, setPreference,
} from '../data/repository';
import {
  dateKey, dueForAircraft, type Aircraft, type ItemDue, type LogEntry, type MaintItem, type TachReading,
} from '../domain';
import { syncReminders } from '../services/reminders';

const SELECTED_KEY = 'selected-aircraft';

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly aircraft: readonly Aircraft[];
  readonly items: readonly MaintItem[];
  readonly entries: readonly LogEntry[];
  readonly readings: readonly TachReading[];
  /** The aircraft shown on the home screen, or null before the first one is added. */
  readonly selected: Aircraft | null;
  /** Items of the selected aircraft, ranked by urgency. */
  readonly dues: readonly ItemDue[];
  readonly today: string;
  select: (id: string) => void;
  refresh: () => Promise<void>;
}

const RecordsContext = createContext<Records | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [aircraft, setAircraft] = useState<Aircraft[]>([]);
  const [items, setItems] = useState<MaintItem[]>([]);
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [readings, setReadings] = useState<TachReading[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

  const refresh = useCallback(async () => {
    try {
      const [a, i, e, r, saved] = await Promise.all([
        listAircraft(), listItems(), listEntries(), listReadings(), getPreference(SELECTED_KEY),
      ]);
      setAircraft(a);
      setItems(i);
      setEntries(e);
      setReadings(r);
      setSelectedId((current) => [current, saved].find((id) => id !== null && a.some((x) => x.id === id)) ?? a[0]?.id ?? null);
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Your records could not be opened.');
    } finally {
      setLoading(false);
      setToday(dateKey(new Date()));
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(dateKey(new Date()));
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (loading) return;
    syncReminders().catch(() => undefined);
  }, [loading, aircraft, items]);

  const select = useCallback((id: string) => {
    setSelectedId(id);
    setPreference(SELECTED_KEY, id).catch(() => undefined);
  }, []);

  const records = useMemo<Records>(() => {
    const selected = aircraft.find((a) => a.id === selectedId) ?? null;
    return {
      loading, error, aircraft, items, entries, readings, selected, today, select, refresh,
      dues: selected ? dueForAircraft(selected, items, today) : [],
    };
  }, [loading, error, aircraft, items, entries, readings, selectedId, today, select, refresh]);

  return <RecordsContext.Provider value={records}>{children}</RecordsContext.Provider>;
}

export function useRecords(): Records {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}
