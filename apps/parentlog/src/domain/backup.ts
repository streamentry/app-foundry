import { asRecord, bool, list, num, readEntry, str, type Rec } from './read.ts';
import { DEFAULT_OTHER_LABEL, type Counters, type Entry, type Settings } from './types.ts';
import { makeCounters, makeSettings } from './validate.ts';

export const BACKUP_FORMAT = 'parentlog-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_CHARS = 10 * 1024 * 1024;
export const MAX_BACKUP_ENTRIES = 20_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly settings: Settings;
  readonly counters: Counters;
  readonly entries: readonly Entry[];
}

export type BackupData = Omit<Backup, 'format' | 'version' | 'exportedAt'>;

export function makeBackup(data: BackupData, now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...data };
}

function assertUnique(values: readonly (string | number)[], label: string): void {
  if (new Set(values).size !== values.length) throw new RangeError(`Backup has duplicate ${label}`);
}

/** Whole-collection integrity: unique ids and numbers, and a counter that can never reuse a number. Throws on the first problem. */
export function assertIntegrity(d: BackupData): void {
  assertUnique(d.entries.map((e) => e.id), 'entry ids');
  assertUnique(d.entries.map((e) => e.seq), 'entry numbers');
  const maxSeq = Math.max(0, ...d.entries.map((e) => e.seq));
  if (d.counters.nextSeq <= maxSeq) throw new RangeError('The number counter would reuse an entry number');
}

function readSettings(v: unknown): Settings {
  const r = asRecord(v, 'Settings');
  const share = r.otherShareBps;
  if (share !== null && typeof share !== 'number') throw new RangeError('Backup field otherShareBps is not a number');
  return makeSettings({
    setupDone: bool(r, 'setupDone'), otherParentLabel: str(r, 'otherParentLabel') || DEFAULT_OTHER_LABEL,
    children: list(r, 'children').map((c) => {
      if (typeof c !== 'string') throw new RangeError('A child name is not text');
      return c;
    }),
    graceMinutes: num(r, 'graceMinutes'), otherShareBps: share, currency: str(r, 'currency'),
  });
}

function readCounters(r: Rec): Counters {
  const c = asRecord(r.counters, 'Counters');
  return makeCounters({ nextSeq: num(c, 'nextSeq') });
}

/** Parses and validates a whole backup file before anything is written. Throws a RangeError with a plain message. */
export function parseBackup(text: string): Backup {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be a ParentLog backup');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new RangeError('That file is not a ParentLog backup');
  }
  const r = asRecord(raw, 'Backup');
  if (r.format !== BACKUP_FORMAT) throw new RangeError('That file is not a ParentLog backup');
  if (r.version !== BACKUP_VERSION) throw new RangeError('This backup was made by a different version and cannot be restored');
  const rawEntries = list(r, 'entries');
  if (rawEntries.length > MAX_BACKUP_ENTRIES) throw new RangeError('Backup has too many entries');
  const data: BackupData = { settings: readSettings(r.settings), counters: readCounters(r), entries: rawEntries.map(readEntry) };
  assertIntegrity(data);
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: str(r, 'exportedAt'), ...data };
}
