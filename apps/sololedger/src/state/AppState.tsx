import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { loadAll, type Records } from '../data/repository';
import { demoOn } from '../demo';
import { demoRecords } from '../demoData.ts';
import {
  buildTape, DEFAULT_COUNTERS, DEFAULT_SETTINGS, dateKey, deviceDecimalSeparator, quarterStartFor, quarterTotals,
  type DecimalSep, type QuarterTotals, type TapeItem,
} from '../domain/index.ts';

const EMPTY: Records = { settings: DEFAULT_SETTINGS, counters: DEFAULT_COUNTERS, rates: [], categories: [], entries: [], quarterEvents: [] };

interface AppValue {
  readonly loading: boolean;
  readonly error: string | null;
  readonly records: Records;
  readonly today: string;
  readonly sep: DecimalSep;
  /** Start date of the quarter that holds today. */
  readonly currentStart: string;
  readonly currentTotals: QuarterTotals;
  readonly tape: readonly TapeItem[];
  /** The entry saved a moment ago, so its line can feed onto the tape. */
  readonly freshId: string | null;
  refresh: () => Promise<void>;
  markFresh: (id: string) => void;
}

const AppContext = createContext<AppValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<Records>(EMPTY);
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

  /** Flags the new line after the sheet has had time to close, so the feed-in is seen. It clears itself. */
  const markFresh = useCallback((id: string) => {
    if (freshTimer.current) clearTimeout(freshTimer.current);
    freshTimer.current = setTimeout(() => {
      setFreshId(id);
      freshTimer.current = setTimeout(() => setFreshId(null), 1000);
    }, 380);
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => () => { if (freshTimer.current) clearTimeout(freshTimer.current); }, []);

  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(dateKey(new Date()));
    });
    return () => sub.remove();
  }, []);

  const value = useMemo<AppValue>(() => {
    const fiscal = records.settings.fiscalStartMonth;
    const currentStart = quarterStartFor(today, fiscal);
    return {
      loading, error, records, today, sep, currentStart, freshId, refresh, markFresh,
      currentTotals: quarterTotals(records.entries, currentStart),
      tape: buildTape(records.entries, fiscal, currentStart, records.quarterEvents),
    };
  }, [loading, error, records, today, sep, freshId, refresh, markFresh]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppStateProvider');
  return value;
}
