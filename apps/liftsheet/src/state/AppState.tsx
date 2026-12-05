import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { getNextNumber, listInspections, listItems, listLines, listTombstones, loadSettings } from '../data/repository';
import {
  DEFAULT_SETTINGS, dateKey, sortSummaries, summarize, unaccountedNumbers,
  type EstimateLine, type Inspection, type Item, type Settings, type Summary, type Tombstone,
} from '../domain/index.ts';

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly inspections: readonly Inspection[];
  readonly items: readonly Item[];
  readonly lines: readonly EstimateLine[];
  readonly tombstones: readonly Tombstone[];
  readonly nextNumber: number;
  readonly settings: Settings;
  readonly summaries: readonly Summary[];
  /** Numbers that were issued but are neither saved nor recorded as deleted. */
  readonly skipped: readonly number[];
  readonly today: string;
  refresh: () => Promise<void>;
}

const RecordsContext = createContext<Records | null>(null);

interface Loaded {
  readonly inspections: readonly Inspection[];
  readonly items: readonly Item[];
  readonly lines: readonly EstimateLine[];
  readonly tombstones: readonly Tombstone[];
  readonly nextNumber: number;
  readonly settings: Settings;
}

const EMPTY: Loaded = { inspections: [], items: [], lines: [], tombstones: [], nextNumber: 1, settings: DEFAULT_SETTINGS };

function group<T>(list: readonly T[], key: (v: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const v of list) map.set(key(v), [...(map.get(key(v)) ?? []), v]);
  return map;
}

function summarizeAll(d: Loaded): Summary[] {
  const items = group(d.items, (i) => i.inspectionId);
  const lines = group(d.lines, (l) => l.inspectionId);
  return sortSummaries(d.inspections.map((i) => summarize(i, items.get(i.id) ?? [], lines.get(i.id) ?? [])));
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Loaded>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

  const refresh = useCallback(async () => {
    try {
      const [inspections, items, lines, tombstones, nextNumber, settings] = await Promise.all([
        listInspections(), listItems(), listLines(), listTombstones(), getNextNumber(), loadSettings(),
      ]);
      setData({ inspections, items, lines, tombstones, nextNumber, settings });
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

  const records = useMemo<Records>(() => ({
    loading, error, ...data, today, refresh,
    summaries: summarizeAll(data),
    skipped: unaccountedNumbers(data.nextNumber, data.inspections, data.tombstones),
  }), [loading, error, data, today, refresh]);

  return <RecordsContext.Provider value={records}>{children}</RecordsContext.Provider>;
}

export function useRecords(): Records {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}
