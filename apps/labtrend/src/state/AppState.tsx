import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { getPreference, loadAll, setPreference, type Records } from '../data/repository';
import { t } from '../i18n';
import { demoOn } from '../demo';
import { demoRecords, DEMO_PERSON_ID } from '../demoData.ts';
import {
  DEFAULT_SETTINGS, dateKey, errorText, deviceDecimalSeparator, medicationEvents,
  type DecimalSep, type MedEvent, type Medication, type Person, type Result, type Span, type Test,
} from '../domain/index.ts';

const EMPTY: Records = { settings: DEFAULT_SETTINGS, persons: [], tests: [], results: [], medications: [] };
const ACTIVE_KEY = 'active-person';

interface AppValue {
  readonly loading: boolean;
  readonly error: string | null;
  readonly records: Records;
  readonly person: Person | null;
  readonly tests: readonly Test[];
  readonly results: readonly Result[];
  readonly medications: readonly Medication[];
  readonly events: readonly MedEvent[];
  readonly today: string;
  readonly sep: DecimalSep;
  readonly span: Span;
  setSpan: (span: Span) => void;
  setActivePerson: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const AppContext = createContext<AppValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<Records>(EMPTY);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [span, setSpanState] = useState<Span>(DEFAULT_SETTINGS.span);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));
  const sep = useMemo(() => deviceDecimalSeparator(), []);
  const first = useRef(true);

  const refresh = useCallback(async () => {
    if (demoOn()) {
      const demo = demoRecords(dateKey(new Date()));
      setRecords(demo);
      setActiveId(DEMO_PERSON_ID);
      if (first.current) setSpanState(demo.settings.span);
      first.current = false;
      setError(null);
      setLoading(false);
      setToday(dateKey(new Date()));
      return;
    }
    try {
      const [all, stored] = await Promise.all([loadAll(), getPreference(ACTIVE_KEY)]);
      setRecords(all);
      setActiveId(stored);
      if (first.current) setSpanState(all.settings.span);
      first.current = false;
      setError(null);
    } catch (e: unknown) {
      setError(errorText(e, t, t.recordsCouldNotOpen));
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

  const setActivePerson = useCallback(async (id: string) => {
    await setPreference(ACTIVE_KEY, id);
    setActiveId(id);
  }, []);

  const value = useMemo<AppValue>(() => {
    const person = records.persons.find((p) => p.id === activeId) ?? records.persons[0] ?? null;
    const tests = records.tests.filter((t) => t.personId === person?.id);
    const ids = new Set(tests.map((t) => t.id));
    const medications = records.medications.filter((m) => m.personId === person?.id);
    return {
      loading, error, records, person, tests, medications, today, sep, span, setSpan: setSpanState, setActivePerson, refresh,
      results: records.results.filter((r) => ids.has(r.testId)),
      events: medicationEvents(medications),
    };
  }, [loading, error, records, activeId, today, sep, span, setActivePerson, refresh]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppStateProvider');
  return value;
}
