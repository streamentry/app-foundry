import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { useProAccess, type ProAccess, type ProPlanConfig } from '@foundry/pro-access';
import { deleteEvent, getPreference, listAnimals, listEvents, saveEvent, setPreference } from '../data/repository';
import {
  dateKey, newId, quickEvent, summarize, type Animal, type AnimalSummary, type CareLogEvent, type QuickAction,
} from '../domain/roster';
import { syncReminders } from '../services/reminders';

export const PRO_PLAN: ProPlanConfig = {
  monthlyProductId: 'app.runlumi.tiniapps.scalerota.pro.monthly',
  annualProductId: 'app.runlumi.tiniapps.scalerota.pro.annual',
  freeAssetLimit: 1,
};

const entitlementStorage = {
  read: () => getPreference('pro-entitlement'),
  write: (value: string) => setPreference('pro-entitlement', value),
};

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly animals: readonly Animal[];
  readonly events: readonly CareLogEvent[];
  readonly summaries: readonly AnimalSummary[];
  readonly today: string;
  refresh: () => Promise<void>;
  /** One-tap log for today. Returns the new entry so the caller can offer undo. */
  quickLog: (summary: AnimalSummary, action: QuickAction) => Promise<CareLogEvent>;
  undo: (eventId: string) => Promise<void>;
}

const RecordsContext = createContext<Records | null>(null);
const ProContext = createContext<ProAccess | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const pro = useProAccess(PRO_PLAN, entitlementStorage);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [events, setEvents] = useState<CareLogEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

  const refresh = useCallback(async () => {
    try {
      const [a, e] = await Promise.all([listAnimals(), listEvents()]);
      setAnimals(a);
      setEvents(e);
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Your records could not be opened.');
    } finally {
      setLoading(false);
      setToday(dateKey(new Date()));
    }
  }, []);

  const quickLog = useCallback(async (summary: AnimalSummary, action: QuickAction) => {
    const now = new Date();
    const event = quickEvent(action, summary.animal.id, summary.lastFeed, dateKey(now), newId('evt'), now.getTime());
    await saveEvent(event);
    await refresh();
    return event;
  }, [refresh]);

  const undo = useCallback(async (eventId: string) => {
    await deleteEvent(eventId);
    await refresh();
  }, [refresh]);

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
  }, [loading, pro.isPro, animals, events]);

  const records = useMemo<Records>(() => ({
    loading, error, animals, events, today, refresh, quickLog, undo,
    summaries: summarize(animals, events, today),
  }), [loading, error, animals, events, today, refresh, quickLog, undo]);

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
