export const DB_NAME = 'bidwalk.db';

export const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS bids (
    id TEXT PRIMARY KEY NOT NULL,
    number INTEGER NOT NULL UNIQUE CHECK (number >= 1),
    title TEXT NOT NULL,
    client TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    currency TEXT NOT NULL,
    markup_bps INTEGER NOT NULL CHECK (markup_bps >= 0 AND markup_bps <= 10000),
    contingency_bps INTEGER NOT NULL CHECK (contingency_bps >= 0 AND contingency_bps <= 10000),
    tax_bps INTEGER NOT NULL CHECK (tax_bps >= 0 AND tax_bps <= 10000),
    notes TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL CHECK (status IN ('draft', 'presented', 'accepted', 'declined', 'void')),
    created_on TEXT NOT NULL,
    presented_on TEXT,
    accepted_name TEXT,
    accepted_on TEXT,
    accepted_method TEXT,
    accepted_note TEXT,
    declined_on TEXT,
    declined_note TEXT,
    voided_on TEXT,
    void_reason TEXT,
    void_from TEXT,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS rooms (
    id TEXT PRIMARY KEY NOT NULL,
    bid_id TEXT NOT NULL REFERENCES bids(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    kind TEXT NOT NULL,
    name TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS rooms_by_bid ON rooms(bid_id, position);
  CREATE TABLE IF NOT EXISTS lines (
    id TEXT PRIMARY KEY NOT NULL,
    room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    qty_hundredths INTEGER NOT NULL CHECK (qty_hundredths >= 1),
    unit TEXT NOT NULL DEFAULT '',
    unit_cost_minor INTEGER NOT NULL CHECK (unit_cost_minor >= 0),
    allowance_minor INTEGER CHECK (allowance_minor IS NULL OR allowance_minor >= 0),
    sel_item TEXT,
    sel_actual_minor INTEGER CHECK (sel_actual_minor IS NULL OR sel_actual_minor >= 0),
    sel_on TEXT
  );
  CREATE INDEX IF NOT EXISTS lines_by_room ON lines(room_id, position);
  CREATE TABLE IF NOT EXISTS deleted_numbers (number INTEGER PRIMARY KEY NOT NULL, deleted_on TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  PRAGMA user_version = 1;
`;

export interface BidRow {
  id: string; number: number; title: string; client: string; address: string; currency: string; markup_bps: number;
  contingency_bps: number; tax_bps: number; notes: string; status: string; created_on: string; presented_on: string | null;
  accepted_name: string | null; accepted_on: string | null; accepted_method: string | null; accepted_note: string | null;
  declined_on: string | null; declined_note: string | null; voided_on: string | null; void_reason: string | null; void_from: string | null;
}
export interface RoomRow { id: string; bid_id: string; position: number; kind: string; name: string }
export interface LineRow {
  id: string; room_id: string; position: number; description: string; category: string; qty_hundredths: number; unit: string;
  unit_cost_minor: number; allowance_minor: number | null; sel_item: string | null; sel_actual_minor: number | null; sel_on: string | null;
}
export interface TombRow { number: number; deleted_on: string }
