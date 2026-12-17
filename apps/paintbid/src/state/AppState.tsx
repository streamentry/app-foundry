import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { listQuotes, listTombstones, loadSettings } from '../data/repository';
import { demoOn } from '../demo';
import { demoRecords } from '../demoData.ts';
import { DEFAULT_SETTINGS, dateKey, deviceDecimalSeparator, type DecimalSep, type Quote, type Settings, type Tombstone } from '../domain/index.ts';

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly quotes: readonly Quote[];
  readonly tombstones: readonly Tombstone[];
  readonly settings: Settings;
  readonly today: string;
  /** The device's decimal separator. Display follows it; storage and CSV keep ".". */
  readonly sep: DecimalSep;
  refresh: () => Promise<void>;
}

const RecordsContext = createContext<Records | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [tombstones, setTombstones] = useState<Tombstone[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

  const refresh = useCallback(async () => {
    if (demoOn()) {
      const demo = demoRecords(dateKey(new Date()));
      setQuotes(demo.quotes);
      setTombstones(demo.tombstones);
      setSettings(demo.settings);
      setError(null);
      setLoading(false);
      setToday(dateKey(new Date()));
      return;
    }
    try {
      const [q, t, s] = await Promise.all([listQuotes(), listTombstones(), loadSettings()]);
      setQuotes(q);
      setTombstones(t);
      setSettings(s);
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Your quotes could not be opened.');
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

  const sep = useMemo(() => deviceDecimalSeparator(), []);
  const records = useMemo<Records>(
    () => ({ loading, error, quotes, tombstones, settings, today, sep, refresh }),
    [loading, error, quotes, tombstones, settings, today, sep, refresh],
  );
  return <RecordsContext.Provider value={records}>{children}</RecordsContext.Provider>;
}

export function useRecords(): Records {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}
