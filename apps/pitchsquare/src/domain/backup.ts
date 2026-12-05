import {
  DEFAULT_SETTINGS, makeJob, makeLine, makePlane, makePriceItem, makeSettings,
  type Job, type JobLine, type Measure, type Plane, type PriceItem, type PriceUnit, type Settings,
} from './model.ts';
import type { UnitSystem } from './units.ts';

export const BACKUP_FORMAT = 'pitchsquare-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_JOBS = 5_000;
export const MAX_BACKUP_PLANES = 100_000;
export const MAX_BACKUP_LINES = 100_000;
export const MAX_BACKUP_ITEMS = 2_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly settings: Settings;
  readonly priceItems: readonly PriceItem[];
  readonly jobs: readonly Job[];
  readonly planes: readonly Plane[];
  readonly lines: readonly JobLine[];
}

export interface Collections {
  readonly settings: Settings;
  readonly priceItems: readonly PriceItem[];
  readonly jobs: readonly Job[];
  readonly planes: readonly Plane[];
  readonly lines: readonly JobLine[];
}

export function makeBackup(data: Collections, now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...data };
}

type Rec = Record<string, unknown>;

function asRecord(value: unknown, label: string): Rec {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Rec;
}

function str(r: Rec, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}

function num(r: Rec, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

function nullableNum(r: Rec, key: string): number | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

function assertUnique(ids: readonly string[], label: string): void {
  if (new Set(ids).size !== ids.length) throw new RangeError(`Backup has duplicate ${label}`);
}

function readSettings(value: unknown): Settings {
  const r = asRecord(value, 'Settings');
  return makeSettings({
    units: str(r, 'units') as UnitSystem, wasteBp: num(r, 'wasteBp'), bundlesTenths: num(r, 'bundlesTenths'), taxBp: num(r, 'taxBp'),
    validDays: num(r, 'validDays'), currency: str(r, 'currency'), businessName: str(r, 'businessName'), businessContact: str(r, 'businessContact'),
  });
}

function readJob(v: unknown): Job {
  const r = asRecord(v, 'Job');
  return makeJob({
    id: str(r, 'id'), client: str(r, 'client'), address: str(r, 'address'), date: str(r, 'date'), units: str(r, 'units') as UnitSystem,
    wasteBp: num(r, 'wasteBp'), bundlesTenths: num(r, 'bundlesTenths'), taxBp: num(r, 'taxBp'), validDays: num(r, 'validDays'),
    notes: str(r, 'notes'), eavesT: num(r, 'eavesT'), rakesT: num(r, 'rakesT'), ridgesT: num(r, 'ridgesT'), hipsT: num(r, 'hipsT'),
    valleysT: num(r, 'valleysT'),
  });
}

function readPlane(v: unknown): Plane {
  const r = asRecord(v, 'Plane');
  return makePlane({
    id: str(r, 'id'), jobId: str(r, 'jobId'), name: str(r, 'name'), lengthT: num(r, 'lengthT'), widthT: num(r, 'widthT'),
    rise: num(r, 'rise'), position: num(r, 'position'),
  });
}

function readItem(v: unknown): PriceItem {
  const r = asRecord(v, 'Price item');
  return makePriceItem({
    id: str(r, 'id'), name: str(r, 'name'), unit: str(r, 'unit') as PriceUnit, measure: str(r, 'measure') as Measure,
    priceCents: nullableNum(r, 'priceCents'), position: num(r, 'position'),
  });
}

function readLine(v: unknown): JobLine {
  const r = asRecord(v, 'Estimate line');
  return makeLine({
    id: str(r, 'id'), jobId: str(r, 'jobId'), name: str(r, 'name'), unit: str(r, 'unit') as PriceUnit, measure: str(r, 'measure') as Measure,
    unitPriceCents: nullableNum(r, 'unitPriceCents'), qtyCenti: nullableNum(r, 'qtyCenti'), position: num(r, 'position'),
  });
}

/** Validates the whole file (shapes, bounds, unique ids, links) before anything is written. */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a PitchSquare backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT || typeof root.version !== 'number') throw new RangeError('This file is not a PitchSquare backup');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of PitchSquare');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');
  const { jobs: j, planes: p, lines: l, priceItems: i } = root;
  if (!Array.isArray(j) || !Array.isArray(p) || !Array.isArray(l) || !Array.isArray(i)) throw new RangeError('Backup is incomplete');
  if (j.length > MAX_BACKUP_JOBS || p.length > MAX_BACKUP_PLANES || l.length > MAX_BACKUP_LINES || i.length > MAX_BACKUP_ITEMS) {
    throw new RangeError('Backup is too large');
  }
  const settings = root.settings === undefined ? DEFAULT_SETTINGS : readSettings(root.settings);
  const priceItems = i.map(readItem);
  const jobs = j.map(readJob);
  const planes = p.map(readPlane);
  const lines = l.map(readLine);
  assertUnique(priceItems.map((x) => x.id), 'price items');
  assertUnique(jobs.map((x) => x.id), 'jobs');
  assertUnique(planes.map((x) => x.id), 'planes');
  assertUnique(lines.map((x) => x.id), 'estimate lines');
  const jobIds = new Set(jobs.map((x) => x.id));
  if (planes.some((x) => !jobIds.has(x.jobId))) throw new RangeError('Backup has planes for a missing job');
  if (lines.some((x) => !jobIds.has(x.jobId))) throw new RangeError('Backup has estimate lines for a missing job');
  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, settings, priceItems, jobs, planes, lines };
}
