import {
  asRecord, list, readMedication, readPerson, readResult, readSettings, readTest, str,
} from './read.ts';
import {
  MAX_MEDICATIONS, MAX_PERSONS, MAX_RESULTS, MAX_TESTS, type Medication, type Person, type Result, type Settings, type Test,
} from './types.ts';

export const BACKUP_FORMAT = 'labtrend-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_CHARS = 10 * 1024 * 1024;

export interface BackupData {
  readonly settings: Settings;
  readonly persons: readonly Person[];
  readonly tests: readonly Test[];
  readonly results: readonly Result[];
  readonly medications: readonly Medication[];
}

export interface Backup extends BackupData {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
}

export function makeBackup(data: BackupData, now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...data };
}

function assertUnique(values: readonly string[], label: string): void {
  if (new Set(values).size !== values.length) throw new RangeError(`Backup has duplicate ${label}`);
}

/** Whole-collection integrity: unique ids and every foreign key. Throws on the first problem. */
export function assertIntegrity(d: BackupData): void {
  if (d.persons.length < 1) throw new RangeError('Backup has no person');
  assertUnique(d.persons.map((p) => p.id), 'person ids');
  assertUnique(d.tests.map((t) => t.id), 'test ids');
  assertUnique(d.results.map((r) => r.id), 'result ids');
  assertUnique(d.medications.map((m) => m.id), 'medication ids');
  assertUnique(d.medications.flatMap((m) => m.doses.map((x) => x.id)), 'dose ids');
  const persons = new Set(d.persons.map((p) => p.id));
  const tests = new Set(d.tests.map((t) => t.id));
  if (d.tests.some((t) => !persons.has(t.personId))) throw new RangeError('A test refers to a missing person');
  if (d.results.some((r) => !tests.has(r.testId))) throw new RangeError('A result refers to a missing test');
  if (d.medications.some((m) => !persons.has(m.personId))) throw new RangeError('A medication refers to a missing person');
}

function capped<T>(items: unknown[], max: number, read: (v: unknown) => T, label: string): T[] {
  if (items.length > max) throw new RangeError(`Backup has too many ${label}`);
  return items.map(read);
}

/** Parses and validates a whole backup file before anything is written. Throws a RangeError with a plain message. */
export function parseBackup(text: string): Backup {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be a LabTrend backup');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new RangeError('That file is not a LabTrend backup');
  }
  const r = asRecord(raw, 'Backup');
  if (r.format !== BACKUP_FORMAT) throw new RangeError('That file is not a LabTrend backup');
  if (r.version !== BACKUP_VERSION) throw new RangeError('This backup was made by a different version and cannot be restored');
  const data: BackupData = {
    settings: readSettings(r.settings),
    persons: capped(list(r, 'persons'), MAX_PERSONS, readPerson, 'people'),
    tests: capped(list(r, 'tests'), MAX_TESTS, readTest, 'tests'),
    results: capped(list(r, 'results'), MAX_RESULTS, readResult, 'results'),
    medications: capped(list(r, 'medications'), MAX_MEDICATIONS, readMedication, 'medications'),
  };
  assertIntegrity(data);
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: str(r, 'exportedAt'), ...data };
}
