import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { getPreference, loadAll, setPreference, type Records } from '../data/repository';
import {
  DEFAULT_COUNTERS, DEFAULT_SETTINGS, dateKey, deviceDecimalSeparator, homeFigures, parseTimer, serializeTimer, sortedJobs,
  type DecimalSep, type HomeFigures, type Quote, type TimerState,
} from '../domain/index.ts';

const EMPTY: Records = {
  settings: DEFAULT_SETTINGS, counters: DEFAULT_COUNTERS, customers: [], priceItems: [], quotes: [], invoices: [], payments: [], tombstones: [],
};

const TIMER_KEY = 'visit-timer';

interface AppValue {
  readonly loading: boolean;
  readonly error: string | null;
  readonly records: Records;
  readonly jobs: readonly Quote[];
  readonly figures: HomeFigures;
  readonly today: string;
  readonly sep: DecimalSep;
  readonly timer: TimerState | null;
  refresh: () => Promise<void>;
  startTimer: (quoteId: string) => Promise<void>;
  clearTimer: () => Promise<void>;
}

const AppContext = createContext<AppValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<Records>(EMPTY);
  const [timer, setTimer] = useState<TimerState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));
  const sep = useMemo(() => deviceDecimalSeparator(), []);

  const refresh = useCallback(async () => {
    try {
      const [all, stored] = await Promise.all([loadAll(), getPreference(TIMER_KEY)]);
      setRecords(all);
      setTimer(parseTimer(stored));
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

  const startTimer = useCallback(async (quoteId: string) => {
    const next: TimerState = { quoteId, startedAt: new Date().toISOString() };
    await setPreference(TIMER_KEY, serializeTimer(next));
    setTimer(next);
  }, []);

  const clearTimer = useCallback(async () => {
    await setPreference(TIMER_KEY, null);
    setTimer(null);
  }, []);

  const value = useMemo<AppValue>(() => ({
    loading, error, records, today, sep, timer, refresh, startTimer, clearTimer,
    jobs: sortedJobs(records.quotes),
    figures: homeFigures(records.quotes, records.invoices, records.payments, today),
  }), [loading, error, records, today, sep, timer, refresh, startTimer, clearTimer]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppStateProvider');
  return value;
}
