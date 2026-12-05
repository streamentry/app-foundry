export const SCHEMA_VERSION = 1;

export const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS inspections (
    id TEXT PRIMARY KEY NOT NULL,
    number INTEGER NOT NULL UNIQUE CHECK (number >= 1),
    status TEXT NOT NULL CHECK (status IN ('open', 'done')),
    created_on TEXT NOT NULL,
    inspected_on TEXT NOT NULL,
    currency TEXT NOT NULL,
    customer_name TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    year INTEGER,
    make TEXT NOT NULL DEFAULT '',
    model TEXT NOT NULL DEFAULT '',
    plate TEXT NOT NULL DEFAULT '',
    vin TEXT NOT NULL DEFAULT '',
    odometer INTEGER CHECK (odometer IS NULL OR odometer >= 0),
    odometer_unit TEXT NOT NULL CHECK (odometer_unit IN ('km', 'mi')),
    notes TEXT NOT NULL DEFAULT '',
    tax_bps INTEGER NOT NULL CHECK (tax_bps >= 0 AND tax_bps <= 10000),
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY NOT NULL,
    inspection_id TEXT NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    name TEXT NOT NULL,
    glyph TEXT NOT NULL,
    grade TEXT NOT NULL CHECK (grade IN ('ungraded', 'ok', 'watch', 'fix')),
    note TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS items_by_inspection ON items(inspection_id, position);
  CREATE TABLE IF NOT EXISTS estimate_lines (
    id TEXT PRIMARY KEY NOT NULL,
    inspection_id TEXT NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
    item_id TEXT REFERENCES items(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    description TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('labor', 'part', 'fee', 'sublet')),
    minutes INTEGER NOT NULL CHECK (minutes >= 0),
    rate_minor INTEGER NOT NULL CHECK (rate_minor >= 0),
    qty_hundredths INTEGER NOT NULL CHECK (qty_hundredths >= 0),
    unit_minor INTEGER NOT NULL CHECK (unit_minor >= 0),
    markup_bps INTEGER NOT NULL CHECK (markup_bps >= 0),
    decision TEXT NOT NULL CHECK (decision IN ('pending', 'approved', 'declined')),
    decided_name TEXT,
    decided_on TEXT,
    decided_method TEXT,
    decided_note TEXT
  );
  CREATE INDEX IF NOT EXISTS lines_by_inspection ON estimate_lines(inspection_id, position);
  CREATE TABLE IF NOT EXISTS deleted_numbers (number INTEGER PRIMARY KEY NOT NULL, deleted_on TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS counters (name TEXT PRIMARY KEY NOT NULL, value INTEGER NOT NULL CHECK (value >= 1));
  INSERT OR IGNORE INTO counters (name, value) VALUES ('inspection', 1);
  CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  PRAGMA user_version = ${SCHEMA_VERSION};
`;

export interface InspectionRow {
  id: string; number: number; status: string; created_on: string; inspected_on: string; currency: string; customer_name: string;
  phone: string; year: number | null; make: string; model: string; plate: string; vin: string; odometer: number | null;
  odometer_unit: string; notes: string; tax_bps: number;
}
export interface ItemRow { id: string; inspection_id: string; position: number; name: string; glyph: string; grade: string; note: string }
export interface LineRow {
  id: string; inspection_id: string; item_id: string | null; position: number; description: string; kind: string; minutes: number;
  rate_minor: number; qty_hundredths: number; unit_minor: number; markup_bps: number; decision: string; decided_name: string | null;
  decided_on: string | null; decided_method: string | null; decided_note: string | null;
}
export interface TombRow { number: number; deleted_on: string }
