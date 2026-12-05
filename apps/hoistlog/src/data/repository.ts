import {
  makeBuilding, makeFinding, makeTask, makeTemplate, makeUnit, makeVisit,
  type Backup, type Building, type CompletedTask, type Finding, type Priority, type Task, type TaskTemplate, type Unit, type UnitType, type Visit,
} from '../domain';
import { getDB, seedStarterTemplates, TEMPLATE_INSERT, type Txn } from './database';

type BuildingRow = { id: string; name: string; address: string; access_notes: string };
type UnitRow = { id: string; building_id: string; designation: string; type: UnitType; registry: string; capacity: string; floors: string };
type TaskRow = { id: string; unit_id: string; name: string; interval_months: number; last_done: string | null };
type TemplateRow = { id: string; name: string; interval_months: number };
type VisitRow = { id: string; building_id: string; unit_id: string; date: string; callback: number; notes: string };
type VisitTaskRow = { visit_id: string; task_id: string | null; name: string };
type FindingRow = {
  id: string; building_id: string; unit_id: string; visit_id: string | null; description: string; priority: Priority;
  red_tagged: number; opened_on: string; closed_on: string | null; resolution: string;
};

const now = (): string => new Date().toISOString();

const BUILDING_UPSERT = `INSERT INTO buildings (id, name, address, access_notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET name=excluded.name, address=excluded.address, access_notes=excluded.access_notes, updated_at=excluded.updated_at`;
const UNIT_UPSERT = `INSERT INTO units (id, building_id, designation, type, registry, capacity, floors, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET designation=excluded.designation, type=excluded.type, registry=excluded.registry,
    capacity=excluded.capacity, floors=excluded.floors, updated_at=excluded.updated_at`;
const TASK_UPSERT = `INSERT INTO tasks (id, unit_id, name, interval_months, last_done, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET name=excluded.name, interval_months=excluded.interval_months, last_done=excluded.last_done, updated_at=excluded.updated_at`;
const VISIT_INSERT = 'INSERT INTO visits (id, building_id, unit_id, date, callback, notes, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)';
const VISIT_TASK_INSERT = 'INSERT INTO visit_tasks (visit_id, position, task_id, name) VALUES (?, ?, ?, ?)';
const FINDING_UPSERT = `INSERT INTO findings (id, building_id, unit_id, visit_id, description, priority, red_tagged, opened_on, closed_on, resolution, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET description=excluded.description, priority=excluded.priority, red_tagged=excluded.red_tagged,
    closed_on=excluded.closed_on, resolution=excluded.resolution, updated_at=excluded.updated_at`;

const buildingParams = (b: Building, at: string) => [b.id, b.name, b.address, b.accessNotes, at, at];
const unitParams = (u: Unit, at: string) => [u.id, u.buildingId, u.designation, u.type, u.registry, u.capacity, u.floors, at, at];
const taskParams = (t: Task, at: string) => [t.id, t.unitId, t.name, t.intervalMonths, t.lastDone, at, at];
const findingParams = (f: Finding, at: string) => [
  f.id, f.buildingId, f.unitId, f.visitId, f.description, f.priority, f.redTagged ? 1 : 0, f.openedOn, f.closedOn, f.resolution, at,
];

export async function listTemplates(): Promise<TaskTemplate[]> {
  const rows = await (await getDB()).getAllAsync<TemplateRow>('SELECT id, name, interval_months FROM templates ORDER BY created_at ASC, rowid ASC');
  return rows.map((r) => makeTemplate({ id: r.id, name: r.name, intervalMonths: r.interval_months }));
}

export async function listBuildings(): Promise<Building[]> {
  const rows = await (await getDB()).getAllAsync<BuildingRow>('SELECT id, name, address, access_notes FROM buildings ORDER BY created_at ASC');
  return rows.map((r) => makeBuilding({ id: r.id, name: r.name, address: r.address, accessNotes: r.access_notes }));
}

export async function listUnits(): Promise<Unit[]> {
  const rows = await (await getDB()).getAllAsync<UnitRow>('SELECT id, building_id, designation, type, registry, capacity, floors FROM units ORDER BY created_at ASC');
  return rows.map((r) => makeUnit({
    id: r.id, buildingId: r.building_id, designation: r.designation, type: r.type, registry: r.registry, capacity: r.capacity, floors: r.floors,
  }));
}

export async function listTasks(): Promise<Task[]> {
  const rows = await (await getDB()).getAllAsync<TaskRow>('SELECT id, unit_id, name, interval_months, last_done FROM tasks ORDER BY created_at ASC');
  return rows.map((r) => makeTask({ id: r.id, unitId: r.unit_id, name: r.name, intervalMonths: r.interval_months, lastDone: r.last_done }));
}

export async function listVisits(): Promise<Visit[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<VisitRow>('SELECT id, building_id, unit_id, date, callback, notes FROM visits ORDER BY date DESC, id DESC');
  const links = await db.getAllAsync<VisitTaskRow>('SELECT visit_id, task_id, name FROM visit_tasks ORDER BY visit_id, position');
  const byVisit = new Map<string, CompletedTask[]>();
  for (const l of links) byVisit.set(l.visit_id, [...(byVisit.get(l.visit_id) ?? []), { taskId: l.task_id, name: l.name }]);
  return rows.map((r) => makeVisit({
    id: r.id, buildingId: r.building_id, unitId: r.unit_id, date: r.date, callback: r.callback === 1, notes: r.notes,
    completed: byVisit.get(r.id) ?? [],
  }));
}

export async function listFindings(): Promise<Finding[]> {
  const rows = await (await getDB()).getAllAsync<FindingRow>(
    'SELECT id, building_id, unit_id, visit_id, description, priority, red_tagged, opened_on, closed_on, resolution FROM findings ORDER BY opened_on DESC, id DESC',
  );
  return rows.map((r) => makeFinding({
    id: r.id, buildingId: r.building_id, unitId: r.unit_id, visitId: r.visit_id, description: r.description, priority: r.priority,
    redTagged: r.red_tagged === 1, openedOn: r.opened_on, closedOn: r.closed_on, resolution: r.resolution,
  }));
}

export async function saveBuilding(building: Building): Promise<void> {
  const b = makeBuilding(building);
  await (await getDB()).runAsync(BUILDING_UPSERT, buildingParams(b, now()));
}

/** Removes the building with its units, tasks, visits and findings. Callers must confirm with the user first. */
export async function deleteBuilding(id: string): Promise<void> {
  await (await getDB()).runAsync('DELETE FROM buildings WHERE id = ?', [id]);
}

export async function saveUnit(unit: Unit): Promise<void> {
  const u = makeUnit(unit);
  await (await getDB()).runAsync(UNIT_UPSERT, unitParams(u, now()));
}

/** Removes the unit with its tasks, visits and findings. Callers must confirm with the user first. */
export async function deleteUnit(id: string): Promise<void> {
  await (await getDB()).runAsync('DELETE FROM units WHERE id = ?', [id]);
}

export async function saveTasks(tasks: readonly Task[]): Promise<void> {
  const valid = tasks.map(makeTask);
  const at = now();
  await (await getDB()).withExclusiveTransactionAsync(async (txn) => {
    for (const t of valid) await txn.runAsync(TASK_UPSERT, taskParams(t, at));
  });
}

/** Visit history keeps the task name; the link to the task itself is cleared by the foreign key. */
export async function deleteTask(id: string): Promise<void> {
  await (await getDB()).runAsync('DELETE FROM tasks WHERE id = ?', [id]);
}

export async function saveTemplate(template: TaskTemplate): Promise<void> {
  const t = makeTemplate(template);
  await (await getDB()).runAsync(
    `${TEMPLATE_INSERT} ON CONFLICT(id) DO UPDATE SET name=excluded.name, interval_months=excluded.interval_months`,
    [t.id, t.name, t.intervalMonths, now()],
  );
}

export async function deleteTemplate(id: string): Promise<void> {
  await (await getDB()).runAsync('DELETE FROM templates WHERE id = ?', [id]);
}

/** Puts back the starter task names that are missing, without touching templates the user edited. */
export async function restoreStarterTemplates(): Promise<void> {
  await seedStarterTemplates(await getDB());
}

/**
 * Saves a visit, moves last-done dates forward for the tasks it completed (never backward), and saves any
 * new findings, all in one transaction.
 */
export async function saveVisit(visit: Visit, newFindings: readonly Finding[]): Promise<void> {
  const v = makeVisit(visit);
  const findings = newFindings.map((f) => makeFinding({ ...f, visitId: v.id, buildingId: v.buildingId, unitId: v.unitId }));
  const at = now();
  await (await getDB()).withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(VISIT_INSERT, [v.id, v.buildingId, v.unitId, v.date, v.callback ? 1 : 0, v.notes, at]);
    let position = 0;
    for (const c of v.completed) {
      await txn.runAsync(VISIT_TASK_INSERT, [v.id, position++, c.taskId, c.name]);
      if (c.taskId === null) continue;
      await txn.runAsync(
        'UPDATE tasks SET last_done = ?, updated_at = ? WHERE id = ? AND unit_id = ? AND (last_done IS NULL OR last_done < ?)',
        [v.date, at, c.taskId, v.unitId, v.date],
      );
    }
    for (const f of findings) await txn.runAsync(FINDING_UPSERT, findingParams(f, at));
  });
}

/** Deleting a visit does not change task dates. Callers must confirm with the user first. */
export async function deleteVisit(id: string): Promise<void> {
  await (await getDB()).runAsync('DELETE FROM visits WHERE id = ?', [id]);
}

export async function saveFinding(finding: Finding): Promise<void> {
  const f = makeFinding(finding);
  await (await getDB()).runAsync(FINDING_UPSERT, findingParams(f, now()));
}

export async function deleteFinding(id: string): Promise<void> {
  await (await getDB()).runAsync('DELETE FROM findings WHERE id = ?', [id]);
}

async function clearRecords(txn: Txn): Promise<void> {
  for (const table of ['findings', 'visit_tasks', 'visits', 'tasks', 'units', 'buildings', 'templates']) {
    await txn.runAsync(`DELETE FROM ${table}`);
  }
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const at = now();
  await (await getDB()).withExclusiveTransactionAsync(async (txn) => {
    await clearRecords(txn);
    for (const t of backup.templates) await txn.runAsync(TEMPLATE_INSERT, [t.id, t.name, t.intervalMonths, at]);
    for (const b of backup.buildings) await txn.runAsync(BUILDING_UPSERT, buildingParams(b, at));
    for (const u of backup.units) await txn.runAsync(UNIT_UPSERT, unitParams(u, at));
    for (const t of backup.tasks) await txn.runAsync(TASK_UPSERT, taskParams(t, at));
    for (const v of backup.visits) {
      await txn.runAsync(VISIT_INSERT, [v.id, v.buildingId, v.unitId, v.date, v.callback ? 1 : 0, v.notes, at]);
      let position = 0;
      for (const c of v.completed) await txn.runAsync(VISIT_TASK_INSERT, [v.id, position++, c.taskId, c.name]);
    }
    for (const f of backup.findings) await txn.runAsync(FINDING_UPSERT, findingParams(f, at));
  });
}

/** Removes every record and puts the starter task names back. Callers must confirm twice with the user first. */
export async function deleteAllRecords(): Promise<void> {
  await (await getDB()).withExclusiveTransactionAsync(async (txn) => {
    await clearRecords(txn);
    await seedStarterTemplates(txn);
  });
}

export async function getPreference(key: string): Promise<string | null> {
  const row = await (await getDB()).getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setPreference(key: string, value: string): Promise<void> {
  await (await getDB()).runAsync(
    'INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
    [key, value],
  );
}
