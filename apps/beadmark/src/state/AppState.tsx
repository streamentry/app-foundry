import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { loadDataset } from '../data/repository';
import { continuityBoard, dateKey, EMPTY_DATASET, type Dataset, type WelderContinuity } from '../domain';
import { syncReminders } from '../services/reminders';

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly data: Dataset;
  readonly board: readonly WelderContinuity[];
  readonly today: string;
  refresh: () => Promise<void>;
}

const RecordsContext = createContext<Records | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Dataset>(EMPTY_DATASET);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

  const refresh = useCallback(async () => {
    try {
      setData(await loadDataset());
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

  const board = useMemo(
    () => continuityBoard(data.welders, data.qualifications, data.tickets, data.settings, today),
    [data, today],
  );

  useEffect(() => {
    if (loading || error) return;
    syncReminders(board, data.settings).catch(() => undefined);
  }, [loading, error, board, data.settings]);

  const records = useMemo<Records>(() => ({ loading, error, data, board, today, refresh }), [loading, error, data, board, today, refresh]);
  return <RecordsContext.Provider value={records}>{children}</RecordsContext.Provider>;
}

export function useRecords(): Records {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}
