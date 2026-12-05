import * as SQLite from 'expo-sqlite';
import type { Backup } from '../domain/backup';
import {
  makeEquipment, makeJob, makePoint, makeReading, makeRoom,
  type Equipment, type EquipmentKind, type Job, type Point, type Reading, type Room,
} from '../domain/model';

type JobRow = {
  id: string; name: string; address: string; loss_date: string; category_label: string; class_label: string;
  notes: string; closed_on: string | null; closed_early: number;
};
type RoomRow = { id: string; job_id: string; name: string; position: number };
type PointRow = {
  id: string; job_id: string; room_id: string; material: string; location: string; mode: string;
  goal_tenths: number | null; position: number;
};
type ReadingRow = {
  id: string; job_id: string; point_id: string; date: string; tenths: number; recorded_at: string;
  edited_at: string | null; original_tenths: number | null;
};
type EquipmentRow = {
  id: string; job_id: string; room_id: string | null; kind: EquipmentKind; label: string; placed_on: string; removed_on: string | null;
};

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('drytrace.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      loss_date TEXT NOT NULL,
      category_label TEXT NOT NULL DEFAULT '',
      class_label TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      closed_on TEXT,
      closed_early INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY NOT NULL,
      job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      position INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS rooms_by_job ON rooms(job_id, position);
    CREATE TABLE IF NOT EXISTS points (
      id TEXT PRIMARY KEY NOT NULL,
      job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
      room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      material TEXT NOT NULL,
      location TEXT NOT NULL DEFAULT '',
      mode TEXT NOT NULL,
      goal_tenths INTEGER CHECK (goal_tenths IS NULL OR goal_tenths >= 0),
      position INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS points_by_room ON points(room_id, position);
    CREATE TABLE IF NOT EXISTS readings (
      id TEXT PRIMARY KEY NOT NULL,
      job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
      point_id TEXT NOT NULL REFERENCES points(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      tenths INTEGER NOT NULL CHECK (tenths >= 0),
      recorded_at TEXT NOT NULL,
      edited_at TEXT,
      original_tenths INTEGER,
      UNIQUE (point_id, date)
    );
    CREATE INDEX IF NOT EXISTS readings_by_job ON readings(job_id, date);
    CREATE TABLE IF NOT EXISTS equipment (
      id TEXT PRIMARY KEY NOT NULL,
      job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
      room_id TEXT REFERENCES rooms(id) ON DELETE SET NULL,
      kind TEXT NOT NULL,
      label TEXT NOT NULL DEFAULT '',
      placed_on TEXT NOT NULL,
      removed_on TEXT
    );
    CREATE INDEX IF NOT EXISTS equipment_by_job ON equipment(job_id, placed_on);
    CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
    PRAGMA user_version = 1;
  `);
  return db;
}

function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = initialize().catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

const toJob = (r: JobRow): Job => makeJob({
  id: r.id, name: r.name, address: r.address, lossDate: r.loss_date, categoryLabel: r.category_label,
  classLabel: r.class_label, notes: r.notes, closedOn: r.closed_on, closedEarly: r.closed_early === 1,
});
const toRoom = (r: RoomRow): Room => makeRoom({ id: r.id, jobId: r.job_id, name: r.name, position: r.position });
const toPoint = (r: PointRow): Point => makePoint({
  id: r.id, jobId: r.job_id, roomId: r.room_id, material: r.material, location: r.location, mode: r.mode,
  goalTenths: r.goal_tenths, position: r.position,
});
const toReading = (r: ReadingRow): Reading => makeReading({
  id: r.id, jobId: r.job_id, pointId: r.point_id, date: r.date, tenths: r.tenths, recordedAt: r.recorded_at,
  editedAt: r.edited_at, originalTenths: r.original_tenths,
});
const toEquipment = (r: EquipmentRow): Equipment => makeEquipment({
  id: r.id, jobId: r.job_id, roomId: r.room_id, kind: r.kind, label: r.label, placedOn: r.placed_on, removedOn: r.removed_on,
});

const JOB_UPSERT = `INSERT INTO jobs (id, name, address, loss_date, category_label, class_label, notes, closed_on, closed_early, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET name=excluded.name, address=excluded.address, loss_date=excluded.loss_date,
    category_label=excluded.category_label, class_label=excluded.class_label, notes=excluded.notes,
    closed_on=excluded.closed_on, closed_early=excluded.closed_early, updated_at=excluded.updated_at`;
const jobParams = (j: Job, now: string) => [
  j.id, j.name, j.address, j.lossDate, j.categoryLabel, j.classLabel, j.notes, j.closedOn, j.closedEarly ? 1 : 0, now, now,
];
const ROOM_UPSERT = `INSERT INTO rooms (id, job_id, name, position) VALUES (?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET name=excluded.name, position=excluded.position`;
const roomParams = (r: Room) => [r.id, r.jobId, r.name, r.position];
const POINT_UPSERT = `INSERT INTO points (id, job_id, room_id, material, location, mode, goal_tenths, position)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET room_id=excluded.room_id, material=excluded.material, location=excluded.location,
    mode=excluded.mode, goal_tenths=excluded.goal_tenths, position=excluded.position`;
const pointParams = (p: Point) => [p.id, p.jobId, p.roomId, p.material, p.location, p.mode, p.goalTenths, p.position];
const READING_UPSERT = `INSERT INTO readings (id, job_id, point_id, date, tenths, recorded_at, edited_at, original_tenths)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET date=excluded.date, tenths=excluded.tenths, edited_at=excluded.edited_at,
    original_tenths=excluded.original_tenths`;
const readingParams = (r: Reading) => [r.id, r.jobId, r.pointId, r.date, r.tenths, r.recordedAt, r.editedAt, r.originalTenths];
const EQUIPMENT_UPSERT = `INSERT INTO equipment (id, job_id, room_id, kind, label, placed_on, removed_on)
  VALUES (?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET room_id=excluded.room_id, kind=excluded.kind, label=excluded.label,
    placed_on=excluded.placed_on, removed_on=excluded.removed_on`;
const equipmentParams = (e: Equipment) => [e.id, e.jobId, e.roomId, e.kind, e.label, e.placedOn, e.removedOn];

export async function listJobs(): Promise<Job[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<JobRow>(
    'SELECT id, name, address, loss_date, category_label, class_label, notes, closed_on, closed_early FROM jobs ORDER BY created_at ASC',
  );
  return rows.map(toJob);
}

export async function listRooms(): Promise<Room[]> {
  const db = await getDB();
  return (await db.getAllAsync<RoomRow>('SELECT id, job_id, name, position FROM rooms ORDER BY job_id, position')).map(toRoom);
}

export async function listPoints(): Promise<Point[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<PointRow>(
    'SELECT id, job_id, room_id, material, location, mode, goal_tenths, position FROM points ORDER BY room_id, position',
  );
  return rows.map(toPoint);
}

export async function listReadings(): Promise<Reading[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<ReadingRow>(
    'SELECT id, job_id, point_id, date, tenths, recorded_at, edited_at, original_tenths FROM readings ORDER BY date ASC',
  );
  return rows.map(toReading);
}

export async function listEquipment(): Promise<Equipment[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<EquipmentRow>(
    'SELECT id, job_id, room_id, kind, label, placed_on, removed_on FROM equipment ORDER BY placed_on ASC',
  );
  return rows.map(toEquipment);
}

/** Saves a job, and optionally its first room, in one transaction. Also used to close or reopen a job. */
export async function saveJob(job: Job, firstRoom?: Room): Promise<void> {
  const j = makeJob(job);
  const room = firstRoom ? makeRoom(firstRoom) : null;
  if (room && room.jobId !== j.id) throw new RangeError('Room belongs to another job');
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(JOB_UPSERT, jobParams(j, now));
    if (room) await txn.runAsync(ROOM_UPSERT, roomParams(room));
  });
}

/** Deletes a job and, via cascade, its rooms, points, readings and equipment. Callers must confirm first. */
export async function deleteJob(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM jobs WHERE id = ?', [id]);
}

export async function saveRoom(room: Room): Promise<void> {
  const db = await getDB();
  await db.runAsync(ROOM_UPSERT, roomParams(makeRoom(room)));
}

/** Removes the room with its points and readings; equipment placed in it stays, with no room. Confirm first. */
export async function deleteRoom(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM rooms WHERE id = ?', [id]);
}

export async function savePoint(point: Point): Promise<void> {
  const db = await getDB();
  await db.runAsync(POINT_UPSERT, pointParams(makePoint(point)));
}

/** Removes the point and all its readings. Callers must confirm first. */
export async function deletePoint(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM points WHERE id = ?', [id]);
}

export async function saveReading(reading: Reading): Promise<void> {
  const db = await getDB();
  await db.runAsync(READING_UPSERT, readingParams(makeReading(reading)));
}

/** Callers must confirm with the user first. */
export async function deleteReading(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM readings WHERE id = ?', [id]);
}

export async function saveEquipment(item: Equipment): Promise<void> {
  const db = await getDB();
  await db.runAsync(EQUIPMENT_UPSERT, equipmentParams(makeEquipment(item)));
}

/** Callers must confirm with the user first. */
export async function deleteEquipment(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM equipment WHERE id = ?', [id]);
}

async function clearAll(txn: SQLite.SQLiteDatabase): Promise<void> {
  await txn.runAsync('DELETE FROM readings');
  await txn.runAsync('DELETE FROM equipment');
  await txn.runAsync('DELETE FROM points');
  await txn.runAsync('DELETE FROM rooms');
  await txn.runAsync('DELETE FROM jobs');
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await clearAll(txn);
    for (const j of backup.jobs) await txn.runAsync(JOB_UPSERT, jobParams(j, now));
    for (const r of backup.rooms) await txn.runAsync(ROOM_UPSERT, roomParams(r));
    for (const p of backup.points) await txn.runAsync(POINT_UPSERT, pointParams(p));
    for (const r of backup.readings) await txn.runAsync(READING_UPSERT, readingParams(r));
    for (const e of backup.equipment) await txn.runAsync(EQUIPMENT_UPSERT, equipmentParams(e));
  });
}

/** Removes every job, room, point, reading and equipment row. Callers must confirm twice first. */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await clearAll(txn);
  });
}

export async function getPreference(key: string): Promise<string | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setPreference(key: string, value: string): Promise<void> {
  const db = await getDB();
  await db.runAsync(
    'INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
    [key, value],
  );
}
