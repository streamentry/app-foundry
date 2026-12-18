import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { loadHome, type Home } from '../data/repository';
import { demoOn, demoRoute } from '../demo';
import { demoRecords } from '../demoData.ts';
import {
  DEFAULT_COUNTERS, DEFAULT_SETTINGS, dateKey, deviceDecimalSeparator, outstandingMinor, type DecimalSep,
} from '../domain/index.ts';

const EMPTY: Home = {
  settings: DEFAULT_SETTINGS, counters: DEFAULT_COUNTERS, labels: [], active: null, today: [], claims: [], recentCodes: [],
};

interface AppValue {
  readonly loading: boolean;
  readonly error: string | null;
  readonly home: Home;
  readonly today: string;
  readonly sep: DecimalSep;
  readonly outstanding: number;
  refresh: () => Promise<void>;
}

const AppContext = createContext<AppValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [home, setHome] = useState<Home>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));
  const sep = useMemo(() => deviceDecimalSeparator(), []);

  const refresh = useCallback(async () => {
    const day = dateKey(new Date());
    if (demoOn()) {
      // Screenshot seed: held in memory only, the database is never opened.
      const demo = demoRecords(Date.now(), day);
      const route = demoRoute();
      setHome({ ...demo, active: route === 'idle' || route === 'session' ? null : demo.active });
      setError(null);
      setLoading(false);
      setToday(day);
      return;
    }
    try {
      setHome(await loadHome(day));
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Your records could not be opened.');
    } finally {
      setLoading(false);
      setToday(day);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const value = useMemo<AppValue>(() => ({
    loading, error, home, today, sep, refresh, outstanding: outstandingMinor(home.claims),
  }), [loading, error, home, today, sep, refresh]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppStateProvider');
  return value;
}
