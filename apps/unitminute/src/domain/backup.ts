import { isActive, logBlockers, unitInputs } from './session.ts';
import { computeUnits } from './units.ts';
import {
  asRecord, list, num, readClaim, readLabel, readSession, str, bool, type Rec,
} from './read.ts';
import { MAX_LABELS, type Claim, type Counters, type ServiceLabel, type Session, type Settings } from './types.ts';
import { makeCounters, makeSettings } from './validate.ts';

export const BACKUP_FORMAT = 'unitminute-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_CHARS = 20 * 1024 * 1024;
export const MAX_BACKUP_SESSIONS = 20_000;
export const MAX_BACKUP_CLAIMS = 5_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly settings: Settings;
  readonly counters: Counters;
  readonly labels: readonly ServiceLabel[];
  readonly sessions: readonly Session[];
  readonly claims: readonly Claim[];
}

export type BackupData = Omit<Backup, 'format' | 'version' | 'exportedAt'>;

export function makeBackup(data: BackupData, now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...data };
}

function assertUnique(values: readonly (string | number)[], label: string): void {
  if (new Set(values).size !== values.length) throw new RangeError(`Backup has duplicate ${label}`);
}

function checkSessionContent(s: Session): void {
  if ((s.status === 'finished' || s.status === 'logged') && s.segments.length === 0) throw new RangeError('A finished session has no segments');
  if (s.tiePicks.length > 0) {
    const tie = computeUnits(unitInputs(s, 0), []).tie;
    const ok = tie !== null && s.tiePicks.length === tie.slots && new Set(s.tiePicks).size === s.tiePicks.length && s.tiePicks.every((p) => tie.codes.includes(p));
    if (!ok) throw new RangeError('A session has a tie choice that does not match its tie');
  }
  if (s.status === 'logged') {
    const blockers = logBlockers(s);
    if (blockers.length > 0) throw new RangeError(`A logged session cannot be restored: ${blockers[0] ?? 'it is incomplete'}`);
  }
}

function checkSessions(sessions: readonly Session[]): void {
  const byId = new Map(sessions.map((s) => [s.id, s] as const));
  if (sessions.filter(isActive).length > 1) throw new RangeError('Backup has more than one session in progress');
  for (const s of sessions) {
    if (s.amendedFromId === null) continue;
    const original = byId.get(s.amendedFromId);
    if (!original || original.id === s.id || original.status !== 'logged' || original.number >= s.number) throw new RangeError('An amended session does not match its original');
  }
  const amendedOnce = sessions.flatMap((s) => (s.amendedFromId === null ? [] : [s.amendedFromId]));
  assertUnique(amendedOnce, 'amendments of one session');
  for (const s of sessions) checkSessionContent(s);
  const segmentIds = sessions.flatMap((s) => s.segments.map((x) => x.id));
  assertUnique(segmentIds, 'segment ids');
}

/** Whole-collection integrity: ids, numbers, counters, foreign keys and status rules. Throws on the first problem. */
export function assertIntegrity(d: BackupData): void {
  assertUnique(d.labels.map((l) => l.id), 'service label ids');
  assertUnique(d.labels.map((l) => l.code.toLowerCase()), 'service codes');
  if (d.labels.length > MAX_LABELS) throw new RangeError('Backup has too many service labels');
  assertUnique(d.sessions.map((s) => s.id), 'session ids');
  assertUnique(d.sessions.map((s) => s.number), 'session numbers');
  assertUnique(d.claims.map((c) => c.id), 'claim ids');
  const maxNumber = Math.max(0, ...d.sessions.map((s) => s.number));
  if (d.counters.nextSession <= maxNumber) throw new RangeError('The session counter would reuse a number');
  checkSessions(d.sessions);
}

function capped<T>(items: unknown[], max: number, read: (v: unknown) => T, label: string): T[] {
  if (items.length > max) throw new RangeError(`Backup has too many ${label}`);
  return items.map(read);
}

function readSettings(r: Rec): Settings {
  const s = asRecord(r.settings, 'Settings');
  return makeSettings({ currency: str(s, 'currency'), setupDone: bool(s, 'setupDone') });
}

function readCounters(r: Rec): Counters {
  const c = asRecord(r.counters, 'Counters');
  return makeCounters({ nextSession: num(c, 'nextSession') });
}

/** Parses and validates a whole backup file before anything is written. Throws a RangeError with a plain message. */
export function parseBackup(text: string): Backup {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be a UnitMinute backup');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new RangeError('That file is not a UnitMinute backup');
  }
  const r = asRecord(raw, 'Backup');
  if (r.format !== BACKUP_FORMAT) throw new RangeError('That file is not a UnitMinute backup');
  if (r.version !== BACKUP_VERSION) throw new RangeError('This backup was made by a different version and cannot be restored');
  const data: BackupData = {
    settings: readSettings(r), counters: readCounters(r),
    labels: capped(list(r, 'labels'), MAX_LABELS, readLabel, 'service labels'),
    sessions: capped(list(r, 'sessions'), MAX_BACKUP_SESSIONS, readSession, 'sessions'),
    claims: capped(list(r, 'claims'), MAX_BACKUP_CLAIMS, readClaim, 'claims'),
  };
  assertIntegrity(data);
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: str(r, 'exportedAt'), ...data };
}
