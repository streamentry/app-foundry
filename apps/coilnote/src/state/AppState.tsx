import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { getPreference, listEquipment, listVisits, setPreference } from '../data/repository';
import { groupBySite, summarizeEquipment, type EquipmentSummary, type SiteGroup } from '../domain/calc';
import { dateKey, type Equipment, type Visit } from '../domain/model';
import { isTempUnit, type TempUnit } from '../domain/units';

const UNIT_KEY = 'temperature-unit';

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly equipment: readonly Equipment[];
  readonly visits: readonly Visit[];
  readonly unit: TempUnit;
  readonly summaries: readonly EquipmentSummary[];
  readonly groups: readonly SiteGroup[];
  readonly today: string;
  refresh: () => Promise<void>;
  setUnit: (unit: TempUnit) => Promise<void>;
}

const RecordsContext = createContext<Records | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [unit, setUnitState] = useState<TempUnit>('F');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

  const refresh = useCallback(async () => {
    try {
      const [e, v, saved] = await Promise.all([listEquipment(), listVisits(), getPreference(UNIT_KEY)]);
      setEquipment(e);
      setVisits(v);
      if (isTempUnit(saved)) setUnitState(saved);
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

  const setUnit = useCallback(async (next: TempUnit) => {
    setUnitState(next);
    await setPreference(UNIT_KEY, next);
  }, []);

  const records = useMemo<Records>(() => {
    const summaries = summarizeEquipment(equipment, visits, unit);
    return { loading, error, equipment, visits, unit, today, refresh, setUnit, summaries, groups: groupBySite(summaries) };
  }, [loading, error, equipment, visits, unit, today, refresh, setUnit]);

  return <RecordsContext.Provider value={records}>{children}</RecordsContext.Provider>;
}

export function useRecords(): Records {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}
