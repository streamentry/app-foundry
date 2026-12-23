/**
 * SQLite schema for ColdHold. Temperatures are tenths of °C as `temperature.ts` stores them (SQLite keeps the extra
 * decimal of a °F entry in an INTEGER column); times are epoch milliseconds. `db.ts` upgrades older databases.
 */
export const SCHEMA_VERSION = 2;
export const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS units (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('cold', 'hot')),
    min_tenths INTEGER,
    max_tenths INTEGER,
    interval_hours INTEGER NOT NULL CHECK (interval_hours BETWEEN 1 AND 24),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS readings (
    id TEXT PRIMARY KEY NOT NULL,
    unit_id TEXT NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    taken_at INTEGER NOT NULL,
    tenths INTEGER NOT NULL,
    initials TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('ok', 'low', 'high')),
    band_min INTEGER,
    band_max INTEGER,
    action TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    recheck_of TEXT REFERENCES readings(id) ON DELETE CASCADE,
    CHECK (status = 'ok' OR action <> '')
  );
  CREATE INDEX IF NOT EXISTS readings_by_unit ON readings(unit_id, taken_at);
  CREATE INDEX IF NOT EXISTS readings_by_time ON readings(taken_at);
  CREATE INDEX IF NOT EXISTS readings_by_recheck ON readings(recheck_of);
  CREATE TABLE IF NOT EXISTS actions (
    id TEXT PRIMARY KEY NOT NULL,
    label TEXT NOT NULL,
    position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS checklist_items (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    phase TEXT NOT NULL CHECK (phase IN ('opening', 'closing')),
    position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS checklist_ticks (
    id TEXT PRIMARY KEY NOT NULL,
    item_id TEXT NOT NULL REFERENCES checklist_items(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    done_at INTEGER NOT NULL,
    initials TEXT NOT NULL,
    UNIQUE (item_id, date)
  );
  CREATE INDEX IF NOT EXISTS ticks_by_date ON checklist_ticks(date);
  CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
`;

export const READING_COLUMNS = 'id, unit_id, taken_at, tenths, initials, status, band_min, band_max, action, note, recheck_of';
