import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import {
  listEquipment, listJobs, listPoints, listReadings, listRooms,
} from '../data/repository';
import { dateKey, type DateKey } from '../domain/dates';
import { summarizeJobs, type JobSummary } from '../domain/drying';
import type { Equipment, Job, Point, Reading, Room } from '../domain/model';
import { syncReminders } from '../services/reminders';

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly jobs: readonly Job[];
  readonly rooms: readonly Room[];
  readonly points: readonly Point[];
  readonly readings: readonly Reading[];
  readonly equipment: readonly Equipment[];
  readonly summaries: readonly JobSummary[];
  readonly today: DateKey;
  refresh: () => Promise<void>;
}

const RecordsContext = createContext<Records | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [points, setPoints] = useState<Point[]>([]);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

  const refresh = useCallback(async () => {
    try {
      const [j, r, p, d, e] = await Promise.all([listJobs(), listRooms(), listPoints(), listReadings(), listEquipment()]);
      setJobs(j);
      setRooms(r);
      setPoints(p);
      setReadings(d);
      setEquipment(e);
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

  const hasActiveJob = useMemo(() => jobs.some((j) => j.closedOn === null), [jobs]);

  useEffect(() => {
    if (loading) return;
    syncReminders(hasActiveJob).catch(() => undefined);
  }, [loading, hasActiveJob]);

  const records = useMemo<Records>(() => ({
    loading, error, jobs, rooms, points, readings, equipment, today, refresh,
    summaries: summarizeJobs(jobs, rooms, points, readings, equipment, today),
  }), [loading, error, jobs, rooms, points, readings, equipment, today, refresh]);

  return <RecordsContext.Provider value={records}>{children}</RecordsContext.Provider>;
}

export function useRecords(): Records {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}
