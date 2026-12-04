import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { useProAccess, type ProAccess, type ProPlanConfig } from '@foundry/pro-access';
import { getPreference, listEntries, listSystems, setPreference } from '../data/repository';
import { dateKey, summarize, type PropertySystem, type ServiceEntry, type SystemSummary } from '../domain/property';
import { syncReminders } from '../services/reminders';

export const PRO_PLAN: ProPlanConfig = {
  monthlyProductId: 'app.runlumi.tiniapps.acrefolio.pro.monthly',
  annualProductId: 'app.runlumi.tiniapps.acrefolio.pro.annual',
  freeAssetLimit: 1,
};

const entitlementStorage = {
  read: () => getPreference('pro-entitlement'),
  write: (value: string) => setPreference('pro-entitlement', value),
};

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly systems: readonly PropertySystem[];
  readonly entries: readonly ServiceEntry[];
  readonly summaries: readonly SystemSummary[];
  readonly today: string;
  refresh: () => Promise<void>;
}

const RecordsContext = createContext<Records | null>(null);
const ProContext = createContext<ProAccess | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const pro = useProAccess(PRO_PLAN, entitlementStorage);
  const [systems, setSystems] = useState<PropertySystem[]>([]);
  const [entries, setEntries] = useState<ServiceEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

  const refresh = useCallback(async () => {
    try {
      const [s, e] = await Promise.all([listSystems(), listEntries()]);
      setSystems(s);
      setEntries(e);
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
    syncReminders(pro.isPro).catch(() => undefined);
  }, [loading, pro.isPro, systems, entries]);

  const records = useMemo<Records>(() => ({
    loading, error, systems, entries, today, refresh,
    summaries: summarize(systems, entries, today),
  }), [loading, error, systems, entries, today, refresh]);

  return (
    <ProContext.Provider value={pro}>
      <RecordsContext.Provider value={records}>{children}</RecordsContext.Provider>
    </ProContext.Provider>
  );
}

export function useRecords(): Records {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}

export function usePro(): ProAccess {
  const value = useContext(ProContext);
  if (!value) throw new Error('usePro must be used inside AppStateProvider');
  return value;
}
