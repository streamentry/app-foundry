import { useSyncExternalStore } from 'react';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { readJob, readSaved } from '../core/check.ts';
import { dayOf, isDay, type Day } from '../core/days.ts';
import type { Book, Job, SavedFabric } from '../core/job.ts';
import { FRESH, readMemory, type Memory } from '../core/memory.ts';
import { sampleJobs } from '../core/sample.ts';
import { DEFAULT_SETTINGS, readSettings, type Settings } from '../core/settings.ts';

/**
 * One row per job, per saved fabric and per note the app makes for itself. A row that cannot be read is shown as such
 * and never touched, so one damaged job costs one job. Everything that belongs together is written in one transaction,
 * and the screen changes only after the write has worked.
 */
const VERSION = 1;
type Kind = 'job' | 'fabric' | 'note';
export type Row = { readonly kind: Kind; readonly id: string; readonly body: string };

export type Shop = {
  readonly phase: 'closed' | 'open' | 'stuck';
  readonly trouble: 'storage' | 'newer' | null;
  readonly jobs: readonly Job[];
  readonly fabrics: readonly SavedFabric[];
  readonly settings: Settings;
  /** The saved settings could not be read and the usual ones stand in for them. */
  readonly settingsLost: boolean;
  readonly memory: Memory;
  readonly backedUpOn: Day | null;
  readonly unread: readonly Row[];
};
export type Change = {
  readonly jobs?: readonly Job[];
  readonly fabrics?: readonly SavedFabric[];
  readonly dropJob?: string;
  readonly dropFabric?: string;
  /** Takes the place of all jobs and fabrics that can be read. */
  readonly replace?: Book;
  readonly settings?: Settings;
  readonly memory?: Memory;
  readonly backedUpOn?: Day;
  readonly forgetUnread?: true;
};
export type Outcome = 'saved' | 'full' | 'refused';

/** For store pictures: made-up jobs, and nothing is read, written or scheduled. */
export const isDemo = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

const CLOSED: Shop = {
  phase: 'closed',
  trouble: null,
  jobs: [],
  fabrics: [],
  settings: DEFAULT_SETTINGS,
  settingsLost: false,
  memory: FRESH,
  backedUpOn: null,
  unread: [],
};
let shop = CLOSED;
let db: SQLiteDatabase | null = null;
const readers = new Set<() => void>();
const show = (next: Shop): void => {
  shop = next;
  for (const reader of readers) reader();
};
const follow = (reader: () => void): (() => void) => {
  readers.add(reader);
  return () => readers.delete(reader);
};
export const now = (): Shop => shop;
export const useShop = (): Shop => useSyncExternalStore(follow, now);

const parse = (body: string): unknown => {
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
};

export function close(): void {
  db = null;
  show(CLOSED);
}

export function open(): void {
  if (isDemo) return show({ ...CLOSED, phase: 'open', jobs: sampleJobs(dayOf(Date.now())) });
  try {
    db ??= openDatabaseSync('boltrun.db');
    const { user_version: version = 0 } =
      db.getFirstSync<{ user_version: number }>('PRAGMA user_version') ?? {};
    if (version > VERSION) return show({ ...CLOSED, phase: 'stuck', trouble: 'newer' });
    if (version < VERSION)
      db.execSync(
        `CREATE TABLE IF NOT EXISTS entries (kind TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY (kind, id));
         PRAGMA user_version = ${VERSION};`,
      );
    show(sortOut(db.getAllSync<Row>('SELECT kind, id, body FROM entries')));
  } catch {
    db = null;
    show({ ...CLOSED, phase: 'stuck', trouble: 'storage' });
  }
}

function sortOut(rows: readonly Row[]): Shop {
  const jobs: Job[] = [];
  const fabrics: SavedFabric[] = [];
  const unread: Row[] = [];
  for (const row of rows) {
    if (row.kind === 'note') continue;
    const job = row.kind === 'job' ? readJob(parse(row.body)) : null;
    const fabric = row.kind === 'fabric' ? readSaved(parse(row.body)) : null;
    if (job?.id === row.id) jobs.push(job);
    else if (fabric?.id === row.id) fabrics.push(fabric);
    else unread.push(row);
  }
  const note = (id: string): string | null =>
    rows.find((r) => r.kind === 'note' && r.id === id)?.body ?? null;
  const raw = note('settings');
  const settings = raw === null ? DEFAULT_SETTINGS : readSettings(parse(raw));
  const backedUpOn = note('backup');
  return {
    phase: 'open',
    trouble: null,
    jobs: inOrder(jobs),
    fabrics: byName(fabrics),
    settings: settings ?? DEFAULT_SETTINGS,
    settingsLost: settings === null,
    memory: readMemory(note('nudges')),
    backedUpOn: isDay(backedUpOn) ? backedUpOn : null,
    unread,
  };
}

/** Last touched first. */
const inOrder = (jobs: readonly Job[]): Job[] =>
  [...jobs].sort((a, b) => b.touchedOn.localeCompare(a.touchedOn) || b.madeAt - a.madeAt);
const byName = (fabrics: readonly SavedFabric[]): SavedFabric[] =>
  [...fabrics].sort((a, b) => a.fabric.name.localeCompare(b.fabric.name) || a.savedAt - b.savedAt);
const merged = <T extends { readonly id: string }>(
  list: readonly T[],
  news: readonly T[],
  drop?: string,
): T[] => {
  const ids = new Set(news.map((n) => n.id));
  return [...news, ...list.filter((x) => !ids.has(x.id) && x.id !== drop)];
};

export function write(change: Change): Outcome {
  if (shop.phase !== 'open') return 'full';
  const jobs = change.replace?.jobs ?? change.jobs ?? [];
  const fabrics = change.replace?.fabrics ?? change.fabrics ?? [];
  // Whatever could not be read back must not be written.
  const sound = jobs.every((j) => readJob(j)) && fabrics.every((f) => readSaved(f));
  if (!sound) return 'refused';
  const moved = stepAside(jobs, fabrics);
  if (!isDemo) {
    try {
      const file = db;
      if (!file) return 'full';
      file.withTransactionSync(() => put(file, change, jobs, fabrics, moved));
    } catch {
      return 'full';
    }
  }
  const { replace, settings, memory, backedUpOn, dropJob, dropFabric, forgetUnread } = change;
  show({
    ...shop,
    jobs: inOrder(merged(replace ? [] : shop.jobs, jobs, dropJob)),
    fabrics: byName(merged(replace ? [] : shop.fabrics, fabrics, dropFabric)),
    settings: settings ?? shop.settings,
    settingsLost: settings ? false : shop.settingsLost,
    memory: memory ?? shop.memory,
    backedUpOn: backedUpOn ?? shop.backedUpOn,
    unread: forgetUnread ? [] : shop.unread.map((r) => moved.find((m) => m.from === r)?.to ?? r),
  });
  return 'saved';
}

type Moved = { readonly from: Row; readonly to: Row };
/** A damaged row is never written over. If something sound needs its id, as after a restore, it gets another one. */
function stepAside(jobs: readonly Job[], fabrics: readonly SavedFabric[]): Moved[] {
  const wanted = new Set([
    ...jobs.map((j) => `job ${j.id}`),
    ...fabrics.map((f) => `fabric ${f.id}`),
  ]);
  const free = (kind: Kind, id: string): boolean =>
    !wanted.has(`${kind} ${id}`) && !shop.unread.some((r) => r.kind === kind && r.id === id);
  return shop.unread
    .filter((r) => wanted.has(`${r.kind} ${r.id}`))
    .map((from) => {
      let n = 1;
      while (!free(from.kind, `${from.id} damaged ${n}`)) n += 1;
      return { from, to: { ...from, id: `${from.id} damaged ${n}` } };
    });
}

function put(
  file: SQLiteDatabase,
  change: Change,
  jobs: readonly Job[],
  fabrics: readonly SavedFabric[],
  moved: readonly Moved[],
): void {
  const set = (kind: Kind, id: string, body: string): void => {
    file.runSync(
      'INSERT OR REPLACE INTO entries (kind, id, body) VALUES (?, ?, ?)',
      kind,
      id,
      body,
    );
  };
  const drop = (kind: Kind, id: string): void => {
    file.runSync('DELETE FROM entries WHERE kind = ? AND id = ?', kind, id);
  };
  if (change.replace) {
    for (const { id } of shop.jobs) drop('job', id);
    for (const { id } of shop.fabrics) drop('fabric', id);
  }
  if (change.dropJob !== undefined) drop('job', change.dropJob);
  if (change.dropFabric !== undefined) drop('fabric', change.dropFabric);
  if (change.forgetUnread) for (const { kind, id } of shop.unread) drop(kind, id);
  for (const { from, to } of moved) {
    file.runSync('UPDATE entries SET id = ? WHERE kind = ? AND id = ?', to.id, from.kind, from.id);
  }
  for (const job of jobs) set('job', job.id, JSON.stringify(job));
  for (const fabric of fabrics) set('fabric', fabric.id, JSON.stringify(fabric));
  if (change.settings) set('note', 'settings', JSON.stringify(change.settings));
  if (change.memory) set('note', 'nudges', JSON.stringify(change.memory));
  if (change.backedUpOn) set('note', 'backup', change.backedUpOn);
}
