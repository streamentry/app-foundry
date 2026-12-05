import { makeSettings, validateDataset } from './records.ts';
import type { Dataset, Process, Result } from './types.ts';

export const BACKUP_FORMAT = 'beadmark-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 25 * 1024 * 1024;
export const LIMITS = { welders: 500, qualifications: 3_000, projects: 1_000, defectTypes: 100, tickets: 50_000 } as const;

export interface Backup extends Dataset {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
}

export function makeBackup(data: Dataset, now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...data };
}

type Raw = Record<string, unknown>;

function asRecord(value: unknown, label: string): Raw {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Raw;
}

function str(r: Raw, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}

function nullableStr(r: Raw, key: string): string | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is not text`);
  return v;
}

function num(r: Raw, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

function list(root: Raw, key: keyof typeof LIMITS): Raw[] {
  const v = root[key];
  if (!Array.isArray(v)) throw new RangeError('Backup is incomplete');
  if (v.length > LIMITS[key]) throw new RangeError('Backup is too large');
  return v.map((item) => asRecord(item, key));
}

/** Parses and fully validates a backup (shapes, bounds, ids, links, corrections) before anything is written. */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a BeadMark backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT || typeof root.version !== 'number') throw new RangeError('This file is not a BeadMark backup');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of BeadMark');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');
  const s = asRecord(root.settings, 'Settings');
  const data = validateDataset({
    welders: list(root, 'welders').map((r) => ({ id: str(r, 'id'), stamp: str(r, 'stamp'), name: str(r, 'name'), notes: str(r, 'notes') })),
    qualifications: list(root, 'qualifications').map((r) => ({
      id: str(r, 'id'), welderId: str(r, 'welderId'), process: str(r, 'process') as Process,
      positions: str(r, 'positions'), qualifiedOn: str(r, 'qualifiedOn'), note: str(r, 'note'),
    })),
    projects: list(root, 'projects').map((r) => ({ id: str(r, 'id'), name: str(r, 'name'), notes: str(r, 'notes') })),
    defectTypes: list(root, 'defectTypes').map((r) => ({ id: str(r, 'id'), label: str(r, 'label') })),
    tickets: list(root, 'tickets').map((r) => ({
      id: str(r, 'id'), projectId: str(r, 'projectId'), jointId: str(r, 'jointId'), date: str(r, 'date'),
      welderId: str(r, 'welderId'), process: str(r, 'process') as Process, position: str(r, 'position'),
      wps: str(r, 'wps'), result: str(r, 'result') as Result, defect: str(r, 'defect'), note: str(r, 'note'),
      correctsId: nullableStr(r, 'correctsId'), loggedAt: str(r, 'loggedAt'),
    })),
    settings: makeSettings({ windowDays: num(s, 'windowDays'), leadDays: num(s, 'leadDays') }),
  });
  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, ...data };
}
