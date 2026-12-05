/** JSON backup: made from the whole collection and validated as a whole (shapes, bounds, links) before any restore. */
import {
  makeEquipment, makeJob, makePoint, makeReading, makeRoom,
  type Equipment, type EquipmentKind, type Job, type Point, type Reading, type Room,
} from './model.ts';

export const BACKUP_FORMAT = 'drytrace-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_JOBS = 1_000;
export const MAX_BACKUP_ROOMS = 10_000;
export const MAX_BACKUP_POINTS = 20_000;
export const MAX_BACKUP_READINGS = 200_000;
export const MAX_BACKUP_EQUIPMENT = 20_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly jobs: readonly Job[];
  readonly rooms: readonly Room[];
  readonly points: readonly Point[];
  readonly readings: readonly Reading[];
  readonly equipment: readonly Equipment[];
}

export interface Collection {
  readonly jobs: readonly Job[];
  readonly rooms: readonly Room[];
  readonly points: readonly Point[];
  readonly readings: readonly Reading[];
  readonly equipment: readonly Equipment[];
}

export function makeBackup(data: Collection, now: Date): Backup {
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

function nullableStr(r: Rec, key: string): string | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is not text`);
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

function bool(r: Rec, key: string): boolean {
  const v = r[key];
  if (typeof v !== 'boolean') throw new RangeError(`Backup field ${key} is not true or false`);
  return v;
}

function assertUnique(ids: readonly string[], label: string): void {
  if (new Set(ids).size !== ids.length) throw new RangeError(`Backup has duplicate ${label}`);
}

function list(root: Rec, key: string, max: number): readonly unknown[] {
  const v = root[key];
  if (!Array.isArray(v)) throw new RangeError('Backup is incomplete');
  if (v.length > max) throw new RangeError('Backup is too large');
  return v;
}

function readJob(v: unknown): Job {
  const r = asRecord(v, 'Job');
  return makeJob({
    id: str(r, 'id'), name: str(r, 'name'), address: str(r, 'address'), lossDate: str(r, 'lossDate'),
    categoryLabel: str(r, 'categoryLabel'), classLabel: str(r, 'classLabel'), notes: str(r, 'notes'),
    closedOn: nullableStr(r, 'closedOn'), closedEarly: bool(r, 'closedEarly'),
  });
}

function readPoint(v: unknown): Point {
  const r = asRecord(v, 'Point');
  return makePoint({
    id: str(r, 'id'), jobId: str(r, 'jobId'), roomId: str(r, 'roomId'), material: str(r, 'material'),
    location: str(r, 'location'), mode: str(r, 'mode'), goalTenths: nullableNum(r, 'goalTenths'), position: num(r, 'position'),
  });
}

function readReading(v: unknown): Reading {
  const r = asRecord(v, 'Reading');
  return makeReading({
    id: str(r, 'id'), jobId: str(r, 'jobId'), pointId: str(r, 'pointId'), date: str(r, 'date'), tenths: num(r, 'tenths'),
    recordedAt: str(r, 'recordedAt'), editedAt: nullableStr(r, 'editedAt'), originalTenths: nullableNum(r, 'originalTenths'),
  });
}

function readEquipment(v: unknown): Equipment {
  const r = asRecord(v, 'Equipment');
  return makeEquipment({
    id: str(r, 'id'), jobId: str(r, 'jobId'), roomId: nullableStr(r, 'roomId'), kind: str(r, 'kind') as EquipmentKind,
    label: str(r, 'label'), placedOn: str(r, 'placedOn'), removedOn: nullableStr(r, 'removedOn'),
  });
}

/** Whole-collection link checks. Throws on the first broken link; nothing is written by the caller before this passes. */
export function assertLinks(data: Collection): void {
  const jobIds = new Set(data.jobs.map((j) => j.id));
  const roomJob = new Map(data.rooms.map((r) => [r.id, r.jobId]));
  const pointJob = new Map(data.points.map((p) => [p.id, p.jobId]));
  if (data.rooms.some((r) => !jobIds.has(r.jobId))) throw new RangeError('Backup has rooms for a missing job');
  for (const p of data.points) {
    if (roomJob.get(p.roomId) === undefined) throw new RangeError('Backup has points in a missing room');
    if (roomJob.get(p.roomId) !== p.jobId) throw new RangeError('Backup has points linked to the wrong job');
  }
  const seen = new Set<string>();
  for (const r of data.readings) {
    if (pointJob.get(r.pointId) === undefined) throw new RangeError('Backup has readings for a missing point');
    if (pointJob.get(r.pointId) !== r.jobId) throw new RangeError('Backup has readings linked to the wrong job');
    const key = `${r.pointId}|${r.date}`;
    if (seen.has(key)) throw new RangeError('Backup has two readings for one point on one day');
    seen.add(key);
  }
  for (const e of data.equipment) {
    if (!jobIds.has(e.jobId)) throw new RangeError('Backup has equipment for a missing job');
    if (e.roomId !== null && roomJob.get(e.roomId) !== e.jobId) throw new RangeError('Backup has equipment in a room of another job');
  }
}

export function parseBackup(json: string): Backup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a DryTrace backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT || typeof root.version !== 'number') throw new RangeError('This file is not a DryTrace backup');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of DryTrace');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');

  const jobs = list(root, 'jobs', MAX_BACKUP_JOBS).map(readJob);
  const rooms = list(root, 'rooms', MAX_BACKUP_ROOMS).map((v) => {
    const r = asRecord(v, 'Room');
    return makeRoom({ id: str(r, 'id'), jobId: str(r, 'jobId'), name: str(r, 'name'), position: num(r, 'position') });
  });
  const points = list(root, 'points', MAX_BACKUP_POINTS).map(readPoint);
  const readings = list(root, 'readings', MAX_BACKUP_READINGS).map(readReading);
  const equipment = list(root, 'equipment', MAX_BACKUP_EQUIPMENT).map(readEquipment);
  assertUnique(jobs.map((j) => j.id), 'jobs');
  assertUnique(rooms.map((r) => r.id), 'rooms');
  assertUnique(points.map((p) => p.id), 'points');
  assertUnique(readings.map((r) => r.id), 'readings');
  assertUnique(equipment.map((e) => e.id), 'equipment');
  const data = { jobs, rooms, points, readings, equipment };
  assertLinks(data);

  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, ...data };
}
