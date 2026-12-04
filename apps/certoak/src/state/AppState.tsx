import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { useProAccess, type ProAccess, type ProPlanConfig } from '@foundry/pro-access';
import { getPreference, listCertifications, listCycles, listEntries, setPreference } from '../data/repository';
import { dateKey, summarize, type CertSummary, type Certification, type CreditEntry, type Cycle } from '../domain/certs';
import { syncReminders } from '../services/reminders';

export const PRO_PLAN: ProPlanConfig = {
  monthlyProductId: 'app.runlumi.tiniapps.certoak.pro.monthly',
  annualProductId: 'app.runlumi.tiniapps.certoak.pro.annual',
  freeAssetLimit: 1,
};

const entitlementStorage = {
  read: () => getPreference('pro-entitlement'),
  write: (value: string) => setPreference('pro-entitlement', value),
};

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly certs: readonly Certification[];
  readonly cycles: readonly Cycle[];
  readonly entries: readonly CreditEntry[];
  readonly summaries: readonly CertSummary[];
  readonly today: string;
  refresh: () => Promise<void>;
}

const RecordsContext = createContext<Records | null>(null);
const ProContext = createContext<ProAccess | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const pro = useProAccess(PRO_PLAN, entitlementStorage);
  const [certs, setCerts] = useState<Certification[]>([]);
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [entries, setEntries] = useState<CreditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

  const refresh = useCallback(async () => {
    try {
      const [c, y, e] = await Promise.all([listCertifications(), listCycles(), listEntries()]);
      setCerts(c);
      setCycles(y);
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
  }, [loading, pro.isPro, certs, cycles, entries]);

  const records = useMemo<Records>(() => ({
    loading, error, certs, cycles, entries, today, refresh,
    summaries: summarize(certs, cycles, entries, today),
  }), [loading, error, certs, cycles, entries, today, refresh]);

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
