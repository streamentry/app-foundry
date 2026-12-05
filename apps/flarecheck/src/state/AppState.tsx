import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import {
  draftAnswerCounts, listDeficiencies, listInspectionHeads, listSites, listTemplates,
} from '../data/repository';
import { dateKey } from '../domain/dates.ts';
import { isOpen, sortDeficiencies } from '../domain/inspection.ts';
import { summarizeSites, type SiteSummary } from '../domain/site.ts';
import type { Deficiency, InspectionHead, Site, Template } from '../domain/types.ts';
import { syncReminders } from '../services/reminders';

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly sites: readonly Site[];
  readonly templates: readonly Template[];
  readonly inspections: readonly InspectionHead[];
  readonly deficiencies: readonly Deficiency[];
  /** Open deficiencies across all sites, worst first. */
  readonly openDeficiencies: readonly Deficiency[];
  readonly summaries: readonly SiteSummary[];
  /** Answered item counts for draft inspections. */
  readonly draftCounts: Readonly<Record<string, number>>;
  readonly today: string;
  refresh: () => Promise<void>;
}

const RecordsContext = createContext<Records | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [sites, setSites] = useState<Site[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [inspections, setInspections] = useState<InspectionHead[]>([]);
  const [deficiencies, setDeficiencies] = useState<Deficiency[]>([]);
  const [draftCounts, setDraftCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

  const refresh = useCallback(async () => {
    try {
      const [s, t, i, d, c] = await Promise.all([listSites(), listTemplates(), listInspectionHeads(), listDeficiencies(), draftAnswerCounts()]);
      setSites(s);
      setTemplates(t);
      setInspections(i);
      setDeficiencies(d);
      setDraftCounts(c);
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
    if (loading || error) return;
    syncReminders(sites, inspections).catch(() => undefined);
  }, [loading, error, sites, inspections, today]);

  const records = useMemo<Records>(() => ({
    loading, error, sites, templates, inspections, deficiencies, draftCounts, today, refresh,
    openDeficiencies: sortDeficiencies(deficiencies.filter(isOpen)),
    summaries: summarizeSites(sites, inspections, deficiencies, today),
  }), [loading, error, sites, templates, inspections, deficiencies, draftCounts, today, refresh]);

  return <RecordsContext.Provider value={records}>{children}</RecordsContext.Provider>;
}

export function useRecords(): Records {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}
