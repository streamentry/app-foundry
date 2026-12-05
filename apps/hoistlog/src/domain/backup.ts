/**
 * Backup make and parse. `parseBackup` validates the whole file (shapes, bounds, ids, links and ownership)
 * before the caller writes anything, so a bad file never changes the stored records.
 */
import {
  makeBuilding, makeFinding, makeTask, makeTemplate, makeUnit, makeVisit,
  type Building, type Finding, type Priority, type Task, type TaskTemplate, type Unit, type UnitType, type Visit,
} from './model.ts';
import { asRecord, assertUnique, bool, list, nullableStr, num, str } from './fields.ts';

export const BACKUP_FORMAT = 'hoistlog-backup';
export const BACKUP_VERSION = 1;
export const MAX_TEMPLATES = 200;
export const MAX_BUILDINGS = 500;
export const MAX_UNITS = 3_000;
export const MAX_TASKS = 30_000;
export const MAX_VISITS = 50_000;
export const MAX_FINDINGS = 20_000;

export interface Records {
  readonly templates: readonly TaskTemplate[];
  readonly buildings: readonly Building[];
  readonly units: readonly Unit[];
  readonly tasks: readonly Task[];
  readonly visits: readonly Visit[];
  readonly findings: readonly Finding[];
}

export interface Backup extends Records {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
}

export function makeBackup(records: Records, now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...records };
}

function parseHeader(json: string): Record<string, unknown> {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a HoistLog backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT || typeof root.version !== 'number') throw new RangeError('This file is not a HoistLog backup');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of HoistLog');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');
  const sizes: readonly [string, number][] = [
    ['templates', MAX_TEMPLATES], ['buildings', MAX_BUILDINGS], ['units', MAX_UNITS],
    ['tasks', MAX_TASKS], ['visits', MAX_VISITS], ['findings', MAX_FINDINGS],
  ];
  for (const [key, max] of sizes) {
    if (list(root, key).length > max) throw new RangeError('Backup is too large');
  }
  return root;
}

function parseVisit(v: unknown): Visit {
  const r = asRecord(v, 'Visit');
  return makeVisit({
    id: str(r, 'id'), buildingId: str(r, 'buildingId'), unitId: str(r, 'unitId'), date: str(r, 'date'),
    callback: bool(r, 'callback'), notes: str(r, 'notes'),
    completed: list(r, 'completed').map((c) => {
      const cr = asRecord(c, 'Completed task');
      return { taskId: nullableStr(cr, 'taskId'), name: str(cr, 'name') };
    }),
  });
}

function parseFinding(v: unknown): Finding {
  const r = asRecord(v, 'Finding');
  return makeFinding({
    id: str(r, 'id'), buildingId: str(r, 'buildingId'), unitId: str(r, 'unitId'), visitId: nullableStr(r, 'visitId'),
    description: str(r, 'description'), priority: str(r, 'priority') as Priority, redTagged: bool(r, 'redTagged'),
    openedOn: str(r, 'openedOn'), closedOn: nullableStr(r, 'closedOn'), resolution: str(r, 'resolution'),
  });
}

function checkLinks(rec: Records): void {
  const buildingIds = new Set(rec.buildings.map((b) => b.id));
  const unitById = new Map(rec.units.map((u) => [u.id, u]));
  const taskById = new Map(rec.tasks.map((t) => [t.id, t]));
  const visitById = new Map(rec.visits.map((v) => [v.id, v]));
  if (rec.units.some((u) => !buildingIds.has(u.buildingId))) throw new RangeError('Backup has units for a missing building');
  if (rec.tasks.some((t) => !unitById.has(t.unitId))) throw new RangeError('Backup has tasks for a missing unit');
  for (const v of rec.visits) {
    const unit = unitById.get(v.unitId);
    if (!unit) throw new RangeError('Backup has visits for a missing unit');
    if (unit.buildingId !== v.buildingId) throw new RangeError('Backup has visits linked to the wrong building');
    for (const c of v.completed) {
      if (c.taskId === null) continue;
      if (taskById.get(c.taskId)?.unitId !== v.unitId) throw new RangeError('Backup has a visit that lists a task from another unit');
    }
  }
  for (const f of rec.findings) {
    const unit = unitById.get(f.unitId);
    if (!unit) throw new RangeError('Backup has findings for a missing unit');
    if (unit.buildingId !== f.buildingId) throw new RangeError('Backup has findings linked to the wrong building');
    if (f.visitId !== null && visitById.get(f.visitId)?.unitId !== f.unitId) throw new RangeError('Backup has a finding linked to the wrong visit');
  }
}

export function parseBackup(json: string): Backup {
  const root = parseHeader(json);
  const templates = list(root, 'templates').map((v) => {
    const r = asRecord(v, 'Template');
    return makeTemplate({ id: str(r, 'id'), name: str(r, 'name'), intervalMonths: num(r, 'intervalMonths') });
  });
  const buildings = list(root, 'buildings').map((v) => {
    const r = asRecord(v, 'Building');
    return makeBuilding({ id: str(r, 'id'), name: str(r, 'name'), address: str(r, 'address'), accessNotes: str(r, 'accessNotes') });
  });
  const units = list(root, 'units').map((v) => {
    const r = asRecord(v, 'Unit');
    return makeUnit({
      id: str(r, 'id'), buildingId: str(r, 'buildingId'), designation: str(r, 'designation'), type: str(r, 'type') as UnitType,
      registry: str(r, 'registry'), capacity: str(r, 'capacity'), floors: str(r, 'floors'),
    });
  });
  const tasks = list(root, 'tasks').map((v) => {
    const r = asRecord(v, 'Task');
    return makeTask({
      id: str(r, 'id'), unitId: str(r, 'unitId'), name: str(r, 'name'), intervalMonths: num(r, 'intervalMonths'),
      lastDone: nullableStr(r, 'lastDone'),
    });
  });
  const visits = list(root, 'visits').map(parseVisit);
  const findings = list(root, 'findings').map(parseFinding);
  assertUnique(templates.map((x) => x.id), 'templates');
  assertUnique(buildings.map((x) => x.id), 'buildings');
  assertUnique(units.map((x) => x.id), 'units');
  assertUnique(tasks.map((x) => x.id), 'tasks');
  assertUnique(visits.map((x) => x.id), 'visits');
  assertUnique(findings.map((x) => x.id), 'findings');
  const records: Records = { templates, buildings, units, tasks, visits, findings };
  checkLinks(records);
  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, ...records };
}
