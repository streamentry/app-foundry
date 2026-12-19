import { fail } from './errors.ts';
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

function assertUnique(values: readonly string[], kind: 'person' | 'test' | 'result' | 'medication' | 'dose'): void {
  if (new Set(values).size !== values.length) fail('backupDuplicate', kind);
}

/** Whole-collection integrity: unique ids and every foreign key. Throws on the first problem. */
export function assertIntegrity(d: BackupData): void {
  if (d.persons.length < 1) fail('backupNoPerson');
  assertUnique(d.persons.map((p) => p.id), 'person');
  assertUnique(d.tests.map((t) => t.id), 'test');
  assertUnique(d.results.map((r) => r.id), 'result');
  assertUnique(d.medications.map((m) => m.id), 'medication');
  assertUnique(d.medications.flatMap((m) => m.doses.map((x) => x.id)), 'dose');
  const persons = new Set(d.persons.map((p) => p.id));
  const tests = new Set(d.tests.map((t) => t.id));
  if (d.tests.some((t) => !persons.has(t.personId))) fail('testMissingPerson');
  if (d.results.some((r) => !tests.has(r.testId))) fail('resultMissingTest');
  if (d.medications.some((m) => !persons.has(m.personId))) fail('medMissingPerson');
}

function capped<T>(items: unknown[], max: number, read: (v: unknown) => T, kind: 'people' | 'tests' | 'results' | 'medications'): T[] {
  if (items.length > max) fail('backupTooMany', kind);
  return items.map(read);
}

/** Parses and validates a whole backup file before anything is written. Throws a RangeError with a plain message. */
export function parseBackup(text: string): Backup {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_CHARS) fail('backupTooLarge');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    fail('backupNotBackup');
  }
  const r = asRecord(raw, 'Backup');
  if (r.format !== BACKUP_FORMAT) fail('backupNotBackup');
  if (r.version !== BACKUP_VERSION) fail('backupVersion');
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
