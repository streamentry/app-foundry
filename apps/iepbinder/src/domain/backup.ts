import { asRecord, list, readChild, readClaim, readIncident, readMeeting, readSettings, str } from './read.ts';
import type { Records } from './types.ts';
import { cleanText } from './validate.ts';

export const BACKUP_FORMAT = 'iepbinder-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_CHARS = 10 * 1024 * 1024;
export const MAX_BACKUP_CHILDREN = 20;
export const MAX_BACKUP_MEETINGS = 5_000;
export const MAX_BACKUP_INCIDENTS = 20_000;
export const MAX_BACKUP_CLAIMS = 20_000;

export interface Backup extends Records {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
}

export function makeBackup(data: Records, now: Date): Backup {
  const { settings, children, meetings, incidents, claims } = data;
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), settings, children, meetings, incidents, claims };
}

function assertUnique(values: readonly string[], label: string): void {
  if (new Set(values).size !== values.length) throw new RangeError(`Backup has duplicate ${label}`);
}

/** Whole-collection integrity: unique ids, foreign keys and the setup rule. Throws on the first problem. */
export function assertIntegrity(d: Records): void {
  assertUnique(d.children.map((c) => c.id), 'child ids');
  assertUnique(d.meetings.map((m) => m.id), 'meeting ids');
  assertUnique(d.meetings.flatMap((m) => m.actions.map((a) => a.id)), 'action ids');
  assertUnique(d.incidents.map((i) => i.id), 'incident ids');
  assertUnique(d.claims.map((c) => c.id), 'claim ids');
  const children = new Set(d.children.map((c) => c.id));
  if (d.meetings.some((m) => !children.has(m.childId))) throw new RangeError('A meeting refers to a missing child');
  if (d.incidents.some((i) => !children.has(i.childId))) throw new RangeError('An incident refers to a missing child');
  if (d.claims.some((c) => !children.has(c.childId))) throw new RangeError('A claim refers to a missing child');
  if (d.settings.setupDone && d.children.length === 0) throw new RangeError('The binder needs at least one child');
}

function capped<T>(items: unknown[], max: number, read: (v: unknown) => T, label: string): T[] {
  if (items.length > max) throw new RangeError(`Backup has too many ${label}`);
  return items.map(read);
}

/** Parses and validates a whole backup file before anything is written. Throws a RangeError with a plain message. */
export function parseBackup(text: string, today?: string): Backup {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be an IEPBinder backup');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new RangeError('That file is not an IEPBinder backup');
  }
  const r = asRecord(raw, 'Backup');
  if (r.format !== BACKUP_FORMAT) throw new RangeError('That file is not an IEPBinder backup');
  if (r.version !== BACKUP_VERSION) throw new RangeError('This backup was made by a different version and cannot be restored');
  const data: Records = {
    settings: readSettings(r.settings),
    children: capped(list(r, 'children'), MAX_BACKUP_CHILDREN, readChild, 'children'),
    meetings: capped(list(r, 'meetings'), MAX_BACKUP_MEETINGS, readMeeting, 'meetings'),
    incidents: capped(list(r, 'incidents'), MAX_BACKUP_INCIDENTS, (v) => readIncident(v, today), 'incidents'),
    claims: capped(list(r, 'claims'), MAX_BACKUP_CLAIMS, readClaim, 'claims'),
  };
  assertIntegrity(data);
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: cleanText(str(r, 'exportedAt'), 'Backup date', { max: 40 }), ...data };
}
