import { useSyncExternalStore } from 'react';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { dayOf } from '../model/days.ts';
import { NO_MEMORY, readMemory, type Memory } from '../model/memory.ts';
import { FIRST_PREFS, readPrefs, type Prefs } from '../model/prefs.ts';
import { sampleJob } from '../model/sample.ts';
import type { Job } from '../model/types.ts';
import { readJob } from '../model/valid.ts';

/**
 * Every job is a row of its own. A row that cannot be read is counted, left as it is and never written to, and the other
 * jobs go on working. What is on screen is what is on the disk: a write comes first, then the change is shown.
 */
const FORMAT = 1;

export type Store = {
  readonly phase: 'new' | 'open' | 'shut';
  /** Last changed first. */
  readonly jobs: readonly Job[];
  readonly unread: number;
  readonly prefs: Prefs;
  /** The settings could not be read, so the first ones are in use until something is chosen again. */
  readonly prefsLost: boolean;
  readonly memory: Memory;
};

/** Builds for store pictures show the sample roof, and nothing is read, written or scheduled. */
export const forPictures = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

let now: Store = {
  phase: 'new',
  jobs: [],
  unread: 0,
  prefs: FIRST_PREFS,
  prefsLost: false,
  memory: NO_MEMORY,
};
let db: SQLiteDatabase | null = null;
const viewers = new Set<() => void>();

function show(next: Partial<Store>): void {
  now = { ...now, ...next };
  for (const look of viewers) look();
}
function follow(look: () => void): () => void {
  viewers.add(look);
  return () => void viewers.delete(look);
}
export const store = (): Store => now;
export const useStore = (): Store => useSyncExternalStore(follow, store);
export const useJob = (id: string): Job | undefined => useStore().jobs.find((j) => j.id === id);

type Row = { readonly id: string; readonly body: string };
function disk(): SQLiteDatabase {
  if (db === null) {
    const opened = openDatabaseSync('arraytag.db');
    opened.execSync(
      `CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL);
       CREATE TABLE IF NOT EXISTS bits (name TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL);`,
    );
    db = opened;
  }
  return db;
}

function parse(text: string | undefined): unknown {
  try {
    return JSON.parse(text ?? 'null');
  } catch {
    return undefined;
  }
}
function jobIn({ id, body }: Row): Job | null {
  const v = parse(body);
  if (typeof v !== 'object' || v === null) return null;
  const { format, job } = v as { format?: unknown; job?: unknown };
  const read = format === FORMAT ? readJob(job) : null;
  return read?.ok === true && read.job.id === id ? read.job : null;
}
const newestFirst = (jobs: readonly Job[]): Job[] =>
  [...jobs].sort((a, b) => b.changedAt - a.changedAt);

const rows = (): Row[] => disk().getAllSync<Row>('SELECT id, body FROM jobs');

/** Reads everything, writes nothing. Can be called again after a failure. */
export function open(): void {
  if (forPictures) {
    const moment = Date.now();
    show({ phase: 'open', jobs: [sampleJob(dayOf(new Date(moment)), moment)] });
    return;
  }
  try {
    const all = rows();
    const jobs = all.map(jobIn).filter((j) => j !== null);
    const bits = new Map(
      disk()
        .getAllSync<{ name: string; body: string }>('SELECT name, body FROM bits')
        .map((b) => [b.name, b.body]),
    );
    const saved = bits.get('prefs');
    const prefs = saved === undefined ? FIRST_PREFS : readPrefs(parse(saved));
    show({
      phase: 'open',
      jobs: newestFirst(jobs),
      unread: all.length - jobs.length,
      prefs: prefs ?? FIRST_PREFS,
      prefsLost: prefs === null,
      memory: readMemory(bits.get('memory') ?? null),
    });
  } catch {
    db = null;
    show({ phase: 'shut' });
  }
}

/** Runs the writes in one go. False when the phone refused, and then nothing was written. */
function write(work: (disk: SQLiteDatabase) => void): boolean {
  if (now.phase !== 'open') return false;
  if (forPictures) return true;
  try {
    const d = disk();
    d.withTransactionSync(() => work(d));
    return true;
  } catch {
    return false;
  }
}
const putJob = (d: SQLiteDatabase, job: Job): void => {
  const body = JSON.stringify({ format: FORMAT, job });
  d.runSync('INSERT OR REPLACE INTO jobs (id, body) VALUES (?, ?)', job.id, body);
};
const putBit = (d: SQLiteDatabase, name: string, value: unknown): void => {
  d.runSync('INSERT OR REPLACE INTO bits (name, body) VALUES (?, ?)', name, JSON.stringify(value));
};

export function saveJob(job: Job): boolean {
  if (!write((d) => putJob(d, job))) return false;
  show({ jobs: newestFirst([job, ...now.jobs.filter((j) => j.id !== job.id)]) });
  return true;
}
export function deleteJob(id: string): boolean {
  if (!write((d) => void d.runSync('DELETE FROM jobs WHERE id = ?', id))) return false;
  show({ jobs: now.jobs.filter((j) => j.id !== id) });
  return true;
}
export function savePrefs(prefs: Prefs): boolean {
  if (!write((d) => putBit(d, 'prefs', prefs))) return false;
  show({ prefs, prefsLost: false });
  return true;
}
export function saveMemory(memory: Memory): boolean {
  if (memory === now.memory) return true;
  if (!write((d) => putBit(d, 'memory', memory))) return false;
  show({ memory });
  return true;
}

/** All jobs and settings make way for others, or nothing changes. Rows that could not be read stay, under another id if needed. */
export function replaceAll(jobs: readonly Job[], prefs: Prefs, memory: Memory): boolean {
  const coming = new Set(jobs.map((j) => j.id));
  const done = write((d) => {
    for (const row of rows()) {
      if (jobIn(row) !== null) d.runSync('DELETE FROM jobs WHERE id = ?', row.id);
      else if (coming.has(row.id))
        d.runSync('UPDATE jobs SET id = ? WHERE id = ?', `unread:${Date.now()}:${row.id}`, row.id);
    }
    for (const job of jobs) putJob(d, job);
    putBit(d, 'prefs', prefs);
    putBit(d, 'memory', memory);
  });
  if (done) show({ jobs: newestFirst(jobs), prefs, prefsLost: false, memory });
  return done;
}

/** The rows that could not be read, word for word, for somebody to look at. */
export function unreadText(): string | null {
  try {
    const lost = rows().filter((r) => jobIn(r) === null);
    return lost.length === 0
      ? null
      : JSON.stringify({ app: 'arraytag', what: 'unread jobs', rows: lost }, null, 1);
  } catch {
    return null;
  }
}
