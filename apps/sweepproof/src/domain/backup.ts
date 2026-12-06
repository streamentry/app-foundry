import { validateCollections, type Collections } from './records.ts';
import { expectArray, expectRecord } from './validate.ts';

export const BACKUP_APP = 'sweepproof';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_CHARS = 10 * 1024 * 1024;

export interface Backup extends Collections {
  readonly app: typeof BACKUP_APP;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
}

export function makeBackup(data: Collections, now: Date): Backup {
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...data };
}

/** Validates the whole file before anything is written. Throws RangeError with a readable message. */
export function parseBackup(text: string): Backup {
  if (text.length > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be a SweepProof backup.');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new RangeError('That file is not a readable SweepProof backup.');
  }
  const b = expectRecord(raw, 'Backup');
  if (b.app !== BACKUP_APP) throw new RangeError('That file is not a SweepProof backup.');
  if (b.version !== BACKUP_VERSION) throw new RangeError('That backup was made by a different version of the app.');
  if (typeof b.exportedAt !== 'string' || Number.isNaN(Date.parse(b.exportedAt))) throw new RangeError('The backup has no valid date.');
  const data = validateCollections({
    sites: expectArray(b.sites, 'Sites', 500),
    areas: expectArray(b.areas, 'Areas', 5_000),
    tasks: expectArray(b.tasks, 'Tasks', 50_000),
    visits: expectArray(b.visits, 'Visits', 50_000),
  });
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: b.exportedAt, ...data };
}
