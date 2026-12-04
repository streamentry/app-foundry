import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { useProAccess, type ProAccess, type ProPlanConfig } from '@foundry/pro-access';
import { getPreference, loadAll, setPreference } from '../data/repository';
import { dateKey, type MeterReading, type Rig, type RigComponent, type ServiceEntry } from '../domain/rig';
import { currentMeters, summarizeRig, type ComponentSummary, type MeterNow } from '../domain/due';
import type { ChecklistItem } from '../domain/records';
import { syncReminders } from '../services/reminders';

export const PRO_PLAN: ProPlanConfig = {
  monthlyProductId: 'app.runlumi.tiniapps.rigatlas.pro.monthly',
  annualProductId: 'app.runlumi.tiniapps.rigatlas.pro.annual',
  freeAssetLimit: 1,
};

const SELECTED_RIG = 'selected-rig';

const entitlementStorage = {
  read: () => getPreference('pro-entitlement'),
  write: (value: string) => setPreference('pro-entitlement', value),
};

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly rigs: readonly Rig[];
  readonly components: readonly RigComponent[];
  readonly entries: readonly ServiceEntry[];
  readonly readings: readonly MeterReading[];
  readonly checklist: readonly ChecklistItem[];
  /** The rig shown on the atlas page, or null when there are none. */
  readonly rig: Rig | null;
  readonly summaries: readonly ComponentSummary[];
  readonly meters: MeterNow;
  readonly today: string;
  selectRig: (id: string) => void;
  refresh: () => Promise<void>;
}

const NO_METERS: MeterNow = { odometer: null, generator: null, engine: null };
const RecordsContext = createContext<Records | null>(null);
const ProContext = createContext<ProAccess | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const pro = useProAccess(PRO_PLAN, entitlementStorage);
  const [rigs, setRigs] = useState<Rig[]>([]);
  const [components, setComponents] = useState<RigComponent[]>([]);
  const [entries, setEntries] = useState<ServiceEntry[]>([]);
  const [readings, setReadings] = useState<MeterReading[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

  const refresh = useCallback(async () => {
    try {
      const all = await loadAll();
      setRigs([...all.rigs]);
      setComponents([...all.components]);
      setEntries([...all.entries]);
      setReadings([...all.readings]);
      setChecklist([...all.checklist]);
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Your records could not be opened.');
    } finally {
      setLoading(false);
      setToday(dateKey(new Date()));
    }
  }, []);

  useEffect(() => {
    getPreference(SELECTED_RIG).then(setSelectedId).catch(() => setSelectedId(null));
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(dateKey(new Date()));
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (loading) return;
    syncReminders(pro.isPro).catch(() => undefined);
  }, [loading, pro.isPro, rigs, components, entries]);

  const selectRig = useCallback((id: string) => {
    setSelectedId(id);
    setPreference(SELECTED_RIG, id).catch(() => undefined);
  }, []);

  const records = useMemo<Records>(() => {
    const rig = rigs.find((r) => r.id === selectedId) ?? rigs[0] ?? null;
    return {
      loading, error, rigs, components, entries, readings, checklist, today, refresh, selectRig, rig,
      summaries: rig ? summarizeRig(rig, components, entries, readings, today) : [],
      meters: rig ? currentMeters(rig, readings, components.filter((c) => c.rigId === rig.id), entries) : NO_METERS,
    };
  }, [loading, error, rigs, components, entries, readings, checklist, today, refresh, selectRig, selectedId]);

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
