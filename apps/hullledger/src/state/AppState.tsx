import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { useProAccess, type ProAccess, type ProPlanConfig } from '@foundry/pro-access';
import { getPreference, loadAll, setPreference } from '../data/repository';
import { dateKey, EMPTY_RECORDS, summarizeFleet, type Records, type VesselSummary } from '../domain';
import { syncReminders } from '../services/reminders';

export const PRO_PLAN: ProPlanConfig = {
  monthlyProductId: 'app.runlumi.tiniapps.hullledger.pro.monthly',
  annualProductId: 'app.runlumi.tiniapps.hullledger.pro.annual',
  freeAssetLimit: 1,
};

const entitlementStorage = {
  read: () => getPreference('pro-entitlement'),
  write: (value: string) => setPreference('pro-entitlement', value),
};

export interface RecordsState {
  readonly loading: boolean;
  readonly error: string | null;
  readonly records: Records;
  readonly fleet: readonly VesselSummary[];
  readonly today: string;
  refresh: () => Promise<void>;
}

const RecordsContext = createContext<RecordsState | null>(null);
const ProContext = createContext<ProAccess | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const pro = useProAccess(PRO_PLAN, entitlementStorage);
  const [records, setRecords] = useState<Records>(EMPTY_RECORDS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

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

  useEffect(() => {
    if (loading) return;
    syncReminders(pro.isPro).catch(() => undefined);
  }, [loading, pro.isPro, records]);

  const value = useMemo<RecordsState>(() => ({
    loading, error, records, today, refresh, fleet: summarizeFleet(records, today),
  }), [loading, error, records, today, refresh]);

  return (
    <ProContext.Provider value={pro}>
      <RecordsContext.Provider value={value}>{children}</RecordsContext.Provider>
    </ProContext.Provider>
  );
}

export function useRecords(): RecordsState {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}

export function usePro(): ProAccess {
  const value = useContext(ProContext);
  if (!value) throw new Error('usePro must be used inside AppStateProvider');
  return value;
}

/** Wraps a save/delete so screens show a plain message instead of failing silently. */
export function errorText(e: unknown, fallback: string): string {
  return e instanceof Error && e.message ? e.message : fallback;
}
