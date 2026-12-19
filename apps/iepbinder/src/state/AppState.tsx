import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { demoOn } from '../demo';
import { demoRecords, DEMO_CHILD_ID } from '../demoData.ts';
import { getPreference, loadAll, setPreference } from '../data/repository';
import {
  dateKey, deviceDecimalSeparator, overview, DEFAULT_SETTINGS, type Child, type Claim, type DecimalSep, type Incident, type Meeting, type Overview,
  type Records,
} from '../domain/index.ts';

const EMPTY: Records = { settings: DEFAULT_SETTINGS, children: [], meetings: [], incidents: [], claims: [] };
const EMPTY_OVERVIEW: Overview = { actionsDue: 0, overdue: 0, claimsOpenMinor: 0, claimsOpenCount: 0, incidentsThisMonth: 0, claimsToFollowUp: 0, incidentsFollowUp: 0, dueNext: [] };
const ACTIVE_KEY = 'active-child';

/** One child's binder: their meetings, incidents and claims, newest first, and the cover-sheet figures. */
export interface Binder {
  readonly meetings: readonly Meeting[];
  readonly incidents: readonly Incident[];
  readonly claims: readonly Claim[];
  readonly figures: Overview;
}

interface AppValue {
  readonly loading: boolean;
  readonly error: string | null;
  readonly records: Records;
  readonly today: string;
  readonly sep: DecimalSep;
  readonly activeChild: Child | null;
  readonly binder: Binder;
  setActiveChild: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const AppContext = createContext<AppValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<Records>(EMPTY);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));
  const sep = useMemo(() => deviceDecimalSeparator(), []);

  const refresh = useCallback(async () => {
    if (demoOn()) {
      setRecords(demoRecords(dateKey(new Date())));
      setActiveId(DEMO_CHILD_ID);
      setError(null);
      setLoading(false);
      setToday(dateKey(new Date()));
      return;
    }
    try {
      const [all, stored] = await Promise.all([loadAll(), getPreference(ACTIVE_KEY)]);
      setRecords(all);
      setActiveId(stored);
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

  const setActiveChild = useCallback(async (id: string) => {
    await setPreference(ACTIVE_KEY, id);
    setActiveId(id);
  }, []);

  const activeChild = useMemo(
    () => records.children.find((c) => c.id === activeId) ?? records.children[0] ?? null,
    [records.children, activeId],
  );

  const binder = useMemo<Binder>(() => {
    if (!activeChild) return { meetings: [], incidents: [], claims: [], figures: EMPTY_OVERVIEW };
    return {
      meetings: records.meetings.filter((m) => m.childId === activeChild.id),
      incidents: records.incidents.filter((i) => i.childId === activeChild.id),
      claims: records.claims.filter((c) => c.childId === activeChild.id),
      figures: overview(records, activeChild.id, today),
    };
  }, [records, activeChild, today]);

  const value = useMemo<AppValue>(
    () => ({ loading, error, records, today, sep, activeChild, binder, setActiveChild, refresh }),
    [loading, error, records, today, sep, activeChild, binder, setActiveChild, refresh],
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppStateProvider');
  return value;
}
