export const DB_NAME = 'sweepproof.db';
export const SCHEMA_VERSION = 1;

/** Dates are ISO local dates, timestamps are epoch milliseconds, weekdays are a 7-bit mask. */
export const SCHEMA_SQL = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS sites (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    address TEXT NOT NULL DEFAULT '',
    contact_name TEXT NOT NULL DEFAULT '',
    contact_phone TEXT NOT NULL DEFAULT '',
    contact_email TEXT NOT NULL DEFAULT '',
    weekdays INTEGER NOT NULL CHECK (weekdays BETWEEN 0 AND 127),
    window_start INTEGER,
    window_end INTEGER,
    start_date TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS areas (
    id TEXT PRIMARY KEY NOT NULL,
    site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    position INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS areas_by_site ON areas(site_id, position);
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY NOT NULL,
    site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    area_id TEXT NOT NULL REFERENCES areas(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    position INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS tasks_by_area ON tasks(area_id, position);
  CREATE TABLE IF NOT EXISTS visits (
    id TEXT PRIMARY KEY NOT NULL,
    site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    cleaner TEXT NOT NULL DEFAULT '',
    started_at INTEGER NOT NULL,
    ended_at INTEGER,
    duration_minutes INTEGER,
    notes TEXT NOT NULL DEFAULT '',
    void_reason TEXT,
    voided_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS visits_by_site ON visits(site_id, date);
  CREATE TABLE IF NOT EXISTS results (
    visit_id TEXT NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
    task_id TEXT NOT NULL,
    position INTEGER NOT NULL,
    area_name TEXT NOT NULL,
    task_name TEXT NOT NULL,
    state TEXT NOT NULL CHECK (state IN ('pending', 'done', 'skipped', 'issue')),
    skip_reason TEXT,
    note TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (visit_id, task_id)
  );
  CREATE TABLE IF NOT EXISTS addenda (
    id TEXT PRIMARY KEY NOT NULL,
    visit_id TEXT NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS addenda_by_visit ON addenda(visit_id, at);
  CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  PRAGMA user_version = ${SCHEMA_VERSION};
`;
