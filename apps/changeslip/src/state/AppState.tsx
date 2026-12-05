import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { listChangeOrders, listProjects, listTombstones, loadSettings } from '../data/repository';
import {
  DEFAULT_SETTINGS, dateKey, summarizeProject,
  type ChangeOrder, type Project, type ProjectSummary, type Settings, type Tombstone,
} from '../domain/index.ts';

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly projects: readonly Project[];
  readonly changeOrders: readonly ChangeOrder[];
  readonly tombstones: readonly Tombstone[];
  readonly summaries: readonly ProjectSummary[];
  readonly settings: Settings;
  readonly today: string;
  refresh: () => Promise<void>;
}

const RecordsContext = createContext<Records | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [changeOrders, setChangeOrders] = useState<ChangeOrder[]>([]);
  const [tombstones, setTombstones] = useState<Tombstone[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

  const refresh = useCallback(async () => {
    try {
      const [p, c, t, s] = await Promise.all([listProjects(), listChangeOrders(), listTombstones(), loadSettings()]);
      setProjects(p);
      setChangeOrders(c);
      setTombstones(t);
      setSettings(s);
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

  const records = useMemo<Records>(() => ({
    loading, error, projects, changeOrders, tombstones, settings, today, refresh,
    summaries: projects.map((p) => summarizeProject(p, changeOrders)),
  }), [loading, error, projects, changeOrders, tombstones, settings, today, refresh]);

  return <RecordsContext.Provider value={records}>{children}</RecordsContext.Provider>;
}

export function useRecords(): Records {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}
