import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getSettings, listJobs, listLines, listPlanes, listPriceItems } from '../data/repository';
import { DEFAULT_SETTINGS, type Job, type JobLine, type Plane, type PriceItem, type Settings } from '../domain/model';
import { summarizeJobs, type JobSummary } from '../domain/summary';

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly jobs: readonly Job[];
  readonly planes: readonly Plane[];
  readonly lines: readonly JobLine[];
  readonly priceItems: readonly PriceItem[];
  readonly settings: Settings;
  readonly summaries: readonly JobSummary[];
  refresh: () => Promise<void>;
}

const RecordsContext = createContext<Records | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [planes, setPlanes] = useState<Plane[]>([]);
  const [lines, setLines] = useState<JobLine[]>([]);
  const [priceItems, setPriceItems] = useState<PriceItem[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [j, p, l, i, s] = await Promise.all([listJobs(), listPlanes(), listLines(), listPriceItems(), getSettings()]);
      setJobs(j);
      setPlanes(p);
      setLines(l);
      setPriceItems(i);
      setSettings(s);
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Your jobs could not be opened.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const value = useMemo<Records>(() => ({
    loading, error, jobs, planes, lines, priceItems, settings, refresh,
    summaries: summarizeJobs(jobs, planes, lines),
  }), [loading, error, jobs, planes, lines, priceItems, settings, refresh]);

  return <RecordsContext.Provider value={value}>{children}</RecordsContext.Provider>;
}

export function useRecords(): Records {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}
