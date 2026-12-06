export const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS quotes (
    id TEXT PRIMARY KEY NOT NULL,
    number INTEGER NOT NULL UNIQUE CHECK (number >= 1),
    prefix TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    currency TEXT NOT NULL,
    unit TEXT NOT NULL CHECK (unit IN ('ft', 'm')),
    discount_minor INTEGER NOT NULL CHECK (discount_minor >= 0),
    tax_bps INTEGER NOT NULL CHECK (tax_bps >= 0 AND tax_bps <= 10000),
    labor_mode INTEGER NOT NULL CHECK (labor_mode IN (0, 1)),
    hourly_minor INTEGER NOT NULL CHECK (hourly_minor >= 0),
    rate_walls INTEGER NOT NULL, rate_ceiling INTEGER NOT NULL, rate_trim INTEGER NOT NULL,
    rate_door INTEGER NOT NULL, rate_window INTEGER NOT NULL,
    paint_coverage INTEGER NOT NULL, paint_price INTEGER NOT NULL, paint_markup_bps INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('draft', 'sent', 'accepted', 'declined', 'void')),
    created_on TEXT NOT NULL,
    sent_on TEXT,
    accepted_name TEXT, accepted_on TEXT, accepted_method TEXT, accepted_note TEXT,
    declined_on TEXT, declined_note TEXT,
    voided_on TEXT, void_reason TEXT, void_from TEXT,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS rooms (
    id TEXT PRIMARY KEY NOT NULL,
    quote_id TEXT NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    name TEXT NOT NULL,
    length_h INTEGER NOT NULL CHECK (length_h >= 1),
    width_h INTEGER NOT NULL CHECK (width_h >= 1),
    height_h INTEGER NOT NULL CHECK (height_h >= 1),
    walls_on INTEGER NOT NULL, walls_coats INTEGER NOT NULL,
    ceiling_on INTEGER NOT NULL, ceiling_coats INTEGER NOT NULL,
    trim_on INTEGER NOT NULL, trim_coats INTEGER NOT NULL,
    doors_on INTEGER NOT NULL, doors_coats INTEGER NOT NULL,
    windows_on INTEGER NOT NULL, windows_coats INTEGER NOT NULL,
    trim_length_h INTEGER,
    door_count INTEGER NOT NULL, window_count INTEGER NOT NULL,
    labor_minutes INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS rooms_by_quote ON rooms(quote_id, position);
  CREATE TABLE IF NOT EXISTS openings (
    id TEXT PRIMARY KEY NOT NULL,
    room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    label TEXT NOT NULL DEFAULT '',
    count INTEGER NOT NULL CHECK (count >= 1),
    area_h INTEGER NOT NULL CHECK (area_h >= 1)
  );
  CREATE INDEX IF NOT EXISTS openings_by_room ON openings(room_id, position);
  CREATE TABLE IF NOT EXISTS deleted_numbers (
    number INTEGER PRIMARY KEY NOT NULL,
    deleted_on TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  PRAGMA user_version = 1;
`;

export interface QuoteRow {
  id: string; number: number; prefix: string; customer_name: string; phone: string; address: string; currency: string; unit: string;
  discount_minor: number; tax_bps: number; labor_mode: number; hourly_minor: number; rate_walls: number; rate_ceiling: number;
  rate_trim: number; rate_door: number; rate_window: number; paint_coverage: number; paint_price: number; paint_markup_bps: number;
  status: string; created_on: string; sent_on: string | null; accepted_name: string | null; accepted_on: string | null;
  accepted_method: string | null; accepted_note: string | null; declined_on: string | null; declined_note: string | null;
  voided_on: string | null; void_reason: string | null; void_from: string | null;
}
export interface RoomRow {
  id: string; quote_id: string; position: number; name: string; length_h: number; width_h: number; height_h: number;
  walls_on: number; walls_coats: number; ceiling_on: number; ceiling_coats: number; trim_on: number; trim_coats: number;
  doors_on: number; doors_coats: number; windows_on: number; windows_coats: number; trim_length_h: number | null;
  door_count: number; window_count: number; labor_minutes: number;
}
export interface OpeningRow { id: string; room_id: string; position: number; label: string; count: number; area_h: number }
export interface TombRow { number: number; deleted_on: string }
