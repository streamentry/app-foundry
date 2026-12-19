import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { demoOn } from '../demo';
import { demoRecords } from '../demoData.ts';
import { EMPTY_RECORDS, loadAll, type Records } from '../data/repository';
import { computeBalance, dateKey, deviceDecimalSeparator, sortNewestFirst, type Balance, type DecimalSep, type Entry } from '../domain/index.ts';

interface AppValue {
  readonly loading: boolean;
  readonly error: string | null;
  readonly records: Records;
  /** Every entry, newest first. */
  readonly entries: readonly Entry[];
  readonly balance: Balance;
  readonly today: string;
  readonly sep: DecimalSep;
  /** The entry that was just saved, so its row can animate in once. */
  readonly freshId: string | null;
  refresh: () => Promise<void>;
  markFresh: (id: string) => void;
}

const AppContext = createContext<AppValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<Records>(EMPTY_RECORDS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));
  const [freshId, setFreshId] = useState<string | null>(null);
  const freshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sep = useMemo(() => deviceDecimalSeparator(), []);

  const refresh = useCallback(async () => {
    try {
      setRecords(demoOn() ? demoRecords(dateKey(new Date())) : await loadAll());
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

  useEffect(() => () => { if (freshTimer.current) clearTimeout(freshTimer.current); }, []);

  const markFresh = useCallback((id: string) => {
    setFreshId(id);
    if (freshTimer.current) clearTimeout(freshTimer.current);
    freshTimer.current = setTimeout(() => setFreshId(null), 1500);
  }, []);

  const value = useMemo<AppValue>(() => ({
    loading, error, records, today, sep, freshId, refresh, markFresh,
    entries: sortNewestFirst(records.entries),
    balance: computeBalance(records.entries),
  }), [loading, error, records, today, sep, freshId, refresh, markFresh]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppStateProvider');
  return value;
}
