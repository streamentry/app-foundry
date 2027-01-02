import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import {
  listBuildings, listFindings, listTasks, listTemplates, listUnits, listVisits,
} from '../data/repository';
import {
  dateKey, routeOrder, totalCounts, type Building, type BuildingSummary, type Counts, type Finding, type Task, type TaskTemplate, type Unit, type Visit,
} from '../domain';
import { syncSummary } from '../services/reminders';
import { t } from '../i18n';

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly templates: readonly TaskTemplate[];
  readonly buildings: readonly Building[];
  readonly units: readonly Unit[];
  readonly tasks: readonly Task[];
  readonly visits: readonly Visit[];
  readonly findings: readonly Finding[];
  /** Buildings in route order with their counts. */
  readonly route: readonly BuildingSummary[];
  readonly totals: Counts;
  readonly today: string;
  refresh: () => Promise<void>;
}

const EMPTY = { templates: [], buildings: [], units: [], tasks: [], visits: [], findings: [] } as const;
const RecordsContext = createContext<Records | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Pick<Records, 'templates' | 'buildings' | 'units' | 'tasks' | 'visits' | 'findings'>>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

  const refresh = useCallback(async () => {
    try {
      const [templates, buildings, units, tasks, visits, findings] = await Promise.all([
        listTemplates(), listBuildings(), listUnits(), listTasks(), listVisits(), listFindings(),
      ]);
      setData({ templates, buildings, units, tasks, visits, findings });
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t.errorMessages.recordsCouldNotOpen);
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
    syncSummary().catch(() => undefined);
  }, [loading, data]);

  const records = useMemo<Records>(() => {
    const route = routeOrder(data.buildings, data.units, data.tasks, data.findings, today);
    return { loading, error, ...data, today, refresh, route, totals: totalCounts(route) };
  }, [loading, error, data, today, refresh]);

  return <RecordsContext.Provider value={records}>{children}</RecordsContext.Provider>;
}

export function useRecords(): Records {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}
