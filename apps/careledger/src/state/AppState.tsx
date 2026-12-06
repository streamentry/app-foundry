import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { loadAll, type Records } from '../data/repository';
import { DEFAULT_SETTINGS, dateKey, deviceDecimalSeparator, type DecimalSep } from '../domain/index.ts';

const EMPTY: Records = { settings: DEFAULT_SETTINGS, recipients: [], bills: [], expenses: [], tasks: [] };

interface AppValue {
  readonly loading: boolean;
  readonly error: string | null;
  readonly records: Records;
  /** Local calendar date, refreshed when the app returns to the foreground. */
  readonly today: string;
  readonly sep: DecimalSep;
  refresh: () => Promise<void>;
}

const AppContext = createContext<AppValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<Records>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));
  const sep = useMemo(() => deviceDecimalSeparator(), []);

  const refresh = useCallback(async () => {
    try {
      setRecords(await loadAll());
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

  const value = useMemo<AppValue>(() => ({ loading, error, records, today, sep, refresh }), [loading, error, records, today, sep, refresh]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppStateProvider');
  return value;
}
