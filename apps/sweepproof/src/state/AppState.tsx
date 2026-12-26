import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import * as repo from '../data/repository';
import { demoOn } from '../demo';
import { DEMO_BUSINESS, demoCollections } from '../demoData.ts';
import {
  addAddendum as domainAddAddendum, dateKey, finishVisit as domainFinish, makeArea, makeSite, makeTask, markPendingDone, newId, parseVisit,
  setTaskResult as domainSetResult, startVisit as domainStart, updateVisitText, voidVisit as domainVoid,
  type Area, type Collections, type ResultState, type Site, type SkipReason, type Task, type Visit,
} from '../domain/index.ts';

export type WeekStart = 0 | 1 | 6;
export interface Preferences {
  readonly businessName: string;
  readonly businessContact: string;
  readonly weekStart: WeekStart;
  readonly onboarded: boolean;
  /** When a backup file was last shared, in epoch ms. Null if never (or older installs). */
  readonly lastBackupAt: number | null;
}

const DEFAULT_PREFS: Preferences = { businessName: '', businessContact: '', weekStart: 1, onboarded: false, lastBackupAt: null };

/** Accepts only a stored positive integer timestamp. '' (cleared) and anything else read as null. */
function readBackupTime(raw: string | undefined): number | null {
  const n = Number(raw ?? '');
  return Number.isInteger(n) && n > 0 ? n : null;
}

function readPrefs(raw: Readonly<Record<string, string>>): Preferences {
  const week = Number(raw.weekStart);
  return {
    businessName: raw.businessName ?? '',
    businessContact: raw.businessContact ?? '',
    weekStart: week === 0 || week === 6 ? week : 1,
    onboarded: raw.onboarded === '1',
    lastBackupAt: readBackupTime(raw.lastBackupAt),
  };
}

export interface Actions {
  refresh: () => Promise<void>;
  saveSite: (site: Site) => Promise<void>;
  deleteSite: (id: string) => Promise<void>;
  saveArea: (area: Area) => Promise<void>;
  deleteArea: (id: string) => Promise<void>;
  saveTask: (task: Task) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  startVisit: (siteId: string, cleaner: string) => Promise<string>;
  setResult: (visitId: string, taskId: string, state: ResultState, detail?: { skipReason?: SkipReason | null; note?: string }) => Promise<Visit>;
  /** Marks the pending tasks among taskIds done. Resolves with the ids that changed. */
  markAreaDone: (visitId: string, taskIds: readonly string[]) => Promise<string[]>;
  /** Returns the tasks among taskIds that are still done back to pending. */
  undoMarked: (visitId: string, taskIds: readonly string[]) => Promise<void>;
  setVisitText: (visitId: string, patch: { cleaner?: string; notes?: string }) => Promise<void>;
  finishVisit: (visitId: string, endedAt?: number) => Promise<Visit>;
  voidVisit: (visitId: string, reason: string) => Promise<void>;
  addAddendum: (visitId: string, text: string) => Promise<void>;
  restore: (data: Collections) => Promise<void>;
  deleteAll: () => Promise<void>;
  resetDatabase: () => Promise<void>;
  setPrefs: (patch: Partial<Preferences>) => Promise<void>;
}

export interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly sites: readonly Site[];
  readonly areas: readonly Area[];
  readonly tasks: readonly Task[];
  readonly visits: readonly Visit[];
  readonly prefs: Preferences;
  /** Local date today; refreshed when the app becomes active. */
  readonly today: string;
  readonly actions: Actions;
}

const RecordsContext = createContext<Records | null>(null);

const replaceById = <T extends { readonly id: string }>(list: readonly T[], item: T): T[] =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

function useMutations(
  data: Collections, setData: (updater: (prev: Collections) => Collections) => void, refresh: () => Promise<void>,
  setPrefsState: (p: Preferences) => void, prefs: Preferences,
): Actions {
  const find = useCallback((id: string): Visit => {
    const v = data.visits.find((x) => x.id === id);
    if (!v) throw new RangeError('That visit no longer exists');
    return v;
  }, [data.visits]);
  const putVisit = useCallback((v: Visit) => setData((d) => ({ ...d, visits: replaceById(d.visits, v) })), [setData]);

  return useMemo<Actions>(() => ({
    refresh,
    saveSite: async (input) => {
      const site = makeSite(input);
      await repo.saveSite(site);
      setData((d) => ({ ...d, sites: replaceById(d.sites, site) }));
    },
    deleteSite: async (id) => {
      await repo.deleteSite(id);
      setData((d) => ({
        sites: d.sites.filter((s) => s.id !== id), areas: d.areas.filter((a) => a.siteId !== id),
        tasks: d.tasks.filter((t) => t.siteId !== id), visits: d.visits.filter((v) => v.siteId !== id),
      }));
    },
    saveArea: async (input) => {
      const area = makeArea(input);
      await repo.saveArea(area);
      setData((d) => ({ ...d, areas: replaceById(d.areas, area) }));
    },
    deleteArea: async (id) => {
      await repo.deleteArea(id);
      setData((d) => ({ ...d, areas: d.areas.filter((a) => a.id !== id), tasks: d.tasks.filter((t) => t.areaId !== id) }));
    },
    saveTask: async (input) => {
      const task = makeTask(input);
      await repo.saveTask(task);
      setData((d) => ({ ...d, tasks: replaceById(d.tasks, task) }));
    },
    deleteTask: async (id) => {
      await repo.deleteTask(id);
      setData((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) }));
    },
    startVisit: async (siteId, cleaner) => {
      const now = Date.now();
      const visit = domainStart({ id: newId('v', now), siteId, areas: data.areas, tasks: data.tasks, cleaner, now });
      await repo.createVisit(visit);
      putVisit(visit);
      return visit.id;
    },
    setResult: async (visitId, taskId, state, detail) => {
      const next = domainSetResult(find(visitId), taskId, state, detail);
      await repo.saveResult(next, taskId);
      putVisit(next);
      return next;
    },
    markAreaDone: async (visitId, taskIds) => {
      const { visit: next, changed } = markPendingDone(find(visitId), taskIds);
      try {
        for (const taskId of changed) await repo.saveResult(next, taskId);
      } catch (e: unknown) {
        await refresh(); // Some rows may have been written: show what is actually stored.
        throw e;
      }
      putVisit(next);
      return changed;
    },
    undoMarked: async (visitId, taskIds) => {
      const reverted: string[] = [];
      let next = find(visitId);
      for (const taskId of taskIds) {
        if (next.results.find((r) => r.taskId === taskId)?.state !== 'done') continue;
        next = domainSetResult(next, taskId, 'pending');
        reverted.push(taskId);
      }
      try {
        for (const taskId of reverted) await repo.saveResult(next, taskId);
      } catch (e: unknown) {
        await refresh();
        throw e;
      }
      putVisit(next);
    },
    setVisitText: async (visitId, patch) => {
      const next = updateVisitText(find(visitId), patch);
      await repo.saveVisitFields(next);
      putVisit(next);
    },
    finishVisit: async (visitId, endedAt) => {
      const now = Date.now();
      const next = domainFinish(find(visitId), endedAt ?? now, now);
      await repo.saveVisitFields(next);
      putVisit(next);
      return next;
    },
    voidVisit: async (visitId, reason) => {
      const next = domainVoid(find(visitId), reason, Date.now());
      await repo.saveVisitFields(next);
      putVisit(next);
    },
    addAddendum: async (visitId, text) => {
      const now = Date.now();
      const next = domainAddAddendum(find(visitId), newId('ad', now), text, now);
      const entry = next.addenda[next.addenda.length - 1];
      if (!entry) throw new RangeError('The addendum could not be saved');
      await repo.saveAddendum(entry);
      putVisit(parseVisit(next));
    },
    restore: async (incoming) => {
      await repo.replaceAll(incoming);
      setData(() => incoming);
    },
    deleteAll: async () => {
      await repo.deleteAllRecords();
      await repo.clearPreferences();
      setData(() => ({ sites: [], areas: [], tasks: [], visits: [] }));
      setPrefsState(DEFAULT_PREFS);
    },
    resetDatabase: async () => {
      await repo.resetDatabase();
      setData(() => ({ sites: [], areas: [], tasks: [], visits: [] }));
      await refresh();
    },
    setPrefs: async (patch) => {
      const next = { ...prefs, ...patch };
      const entries: [string, string][] = [
        ['businessName', next.businessName], ['businessContact', next.businessContact],
        ['weekStart', String(next.weekStart)], ['onboarded', next.onboarded ? '1' : '0'],
        ['lastBackupAt', next.lastBackupAt === null ? '' : String(next.lastBackupAt)],
      ];
      for (const [k, v] of entries) await repo.setPreference(k, v);
      setPrefsState(next);
    },
  }), [find, putVisit, setData, refresh, setPrefsState, prefs, data.areas, data.tasks]);
}

const EMPTY: Collections = { sites: [], areas: [], tasks: [], visits: [] };

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [data, setDataState] = useState<Collections>(EMPTY);
  const [prefs, setPrefsState] = useState<Preferences>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(Date.now()));

  const refresh = useCallback(async () => {
    try {
      if (demoOn()) {
        // Store screenshots only (EXPO_PUBLIC_DEMO_SEED=1 builds): fictional records, never written to the database.
        setDataState(demoCollections(Date.now()));
        setPrefsState({ ...DEFAULT_PREFS, businessName: DEMO_BUSINESS, onboarded: true, lastBackupAt: Date.now() });
        setError(null);
        return;
      }
      const [collections, raw] = await Promise.all([repo.loadCollections(), repo.loadPreferences()]);
      setDataState(collections);
      setPrefsState(readPrefs(raw));
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Your records could not be opened.');
    } finally {
      setLoading(false);
      setToday(dateKey(Date.now()));
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(dateKey(Date.now()));
    });
    return () => sub.remove();
  }, []);

  const setData = useCallback((updater: (prev: Collections) => Collections) => setDataState(updater), []);
  const actions = useMutations(data, setData, refresh, setPrefsState, prefs);

  const records = useMemo<Records>(
    () => ({ loading, error, ...data, prefs, today, actions }),
    [loading, error, data, prefs, today, actions],
  );
  return <RecordsContext.Provider value={records}>{children}</RecordsContext.Provider>;
}

export function useRecords(): Records {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}
