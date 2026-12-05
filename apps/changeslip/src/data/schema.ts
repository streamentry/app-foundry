export const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    client TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    currency TEXT NOT NULL,
    original_minor INTEGER NOT NULL CHECK (original_minor >= 0),
    next_number INTEGER NOT NULL CHECK (next_number >= 1),
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS change_orders (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    number INTEGER NOT NULL CHECK (number >= 1),
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    reason TEXT NOT NULL,
    is_credit INTEGER NOT NULL CHECK (is_credit IN (0, 1)),
    time_impact_days INTEGER NOT NULL CHECK (time_impact_days >= 0),
    tax_bps INTEGER NOT NULL CHECK (tax_bps >= 0 AND tax_bps <= 10000),
    status TEXT NOT NULL CHECK (status IN ('draft', 'sent', 'approved', 'rejected', 'void')),
    created_on TEXT NOT NULL,
    sent_on TEXT,
    approver_name TEXT,
    approved_on TEXT,
    approval_method TEXT,
    approval_note TEXT,
    rejected_on TEXT,
    rejection_note TEXT,
    voided_on TEXT,
    void_reason TEXT,
    void_from TEXT,
    updated_at TEXT NOT NULL,
    UNIQUE (project_id, number)
  );
  CREATE INDEX IF NOT EXISTS change_orders_by_project ON change_orders(project_id, number);
  CREATE TABLE IF NOT EXISTS line_items (
    id TEXT PRIMARY KEY NOT NULL,
    change_order_id TEXT NOT NULL REFERENCES change_orders(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    description TEXT NOT NULL,
    qty_hundredths INTEGER NOT NULL CHECK (qty_hundredths >= 1),
    unit TEXT NOT NULL DEFAULT '',
    unit_price_minor INTEGER NOT NULL CHECK (unit_price_minor >= 0)
  );
  CREATE INDEX IF NOT EXISTS line_items_by_co ON line_items(change_order_id, position);
  CREATE TABLE IF NOT EXISTS deleted_numbers (
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    number INTEGER NOT NULL,
    deleted_on TEXT NOT NULL,
    PRIMARY KEY (project_id, number)
  );
  CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  PRAGMA user_version = 1;
`;

export interface ProjectRow {
  id: string; name: string; client: string; address: string; currency: string; original_minor: number; next_number: number; notes: string;
}
export interface CoRow {
  id: string; project_id: string; number: number; title: string; description: string; reason: string; is_credit: number;
  time_impact_days: number; tax_bps: number; status: string; created_on: string; sent_on: string | null;
  approver_name: string | null; approved_on: string | null; approval_method: string | null; approval_note: string | null;
  rejected_on: string | null; rejection_note: string | null; voided_on: string | null; void_reason: string | null; void_from: string | null;
}
export interface LineRow {
  id: string; change_order_id: string; position: number; description: string; qty_hundredths: number; unit: string; unit_price_minor: number;
}
export interface TombRow { project_id: string; number: number; deleted_on: string }
