/** CSV export (formula-injection safe) and whole-collection backup validation. */
import { formatMoney } from './money.ts';
import { findViolation, formatHours, meterPoints } from './meter.ts';
import type { Records } from './due.ts';
import {
  DONE_BY_LABELS, EQUIPMENT_LABELS, equipmentName, makeCheckItem, makeEntry, makeEquipment, makeReading,
  makeServiceItem, makeVessel, serviceName, VESSEL_LABELS,
  type ChecklistItem, type DoneBy, type EquipmentItem, type EquipmentKind, type MeterReading, type ServiceEntry,
  type ServiceItem, type ServiceKind, type Vessel, type VesselType,
} from './vessel.ts';

export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r|%]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export const CSV_HEADER = ['Vessel', 'Vessel type', 'Record', 'Item', 'Date', 'Engine hours', 'Done by', 'Cost', 'Note'] as const;

/** One ledger: service log, meter readings and equipment expiry dates, oldest first per vessel. */
export function toCSV(records: Records): string {
  const rows: string[][] = [[...CSV_HEADER]];
  const itemById = new Map(records.items.map((i) => [i.id, i]));
  for (const v of records.vessels) {
    const lines: { date: string; row: string[] }[] = [];
    const base = [v.name, VESSEL_LABELS[v.type]];
    for (const e of records.entries) {
      const item = itemById.get(e.itemId);
      if (!item || item.vesselId !== v.id) continue;
      lines.push({ date: e.date, row: [...base, 'Service', serviceName(item), e.date, formatHours(e.tenths), DONE_BY_LABELS[e.doneBy], formatMoney(e.costMinor), `${e.meterReset ? '[meter reset] ' : ''}${e.note}`] });
    }
    for (const r of records.readings.filter((x) => x.vesselId === v.id)) {
      lines.push({ date: r.date, row: [...base, 'Meter reading', 'Engine hours', r.date, formatHours(r.tenths), '', '', r.meterReset ? '[meter reset]' : ''] });
    }
    for (const q of records.equipment.filter((x) => x.vesselId === v.id)) {
      lines.push({ date: q.expires, row: [...base, 'Expiry date (owner-entered)', `${equipmentName(q)} (${EQUIPMENT_LABELS[q.kind]})`, q.expires, '', '', '', q.notes] });
    }
    lines.sort((a, b) => a.date.localeCompare(b.date));
    rows.push(...lines.map((l) => l.row));
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export const BACKUP_FORMAT = 'hullledger-backup';
export const BACKUP_VERSION = 1;
export const BACKUP_LIMITS = { vessels: 200, readings: 50_000, items: 5_000, entries: 50_000, equipment: 5_000, checklist: 16_000 } as const;

export interface Backup extends Records {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
}

export function makeBackup(records: Records, now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...records };
}

type Raw = Record<string, unknown>;

function asRecord(value: unknown, label: string): Raw {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Raw;
}

function str(r: Raw, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}

function num(r: Raw, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

function nullableNum(r: Raw, key: string): number | null {
  const v = r[key];
  return v === null || v === undefined ? null : num(r, key);
}

function nullableStr(r: Raw, key: string): string | null {
  const v = r[key];
  return v === null || v === undefined ? null : str(r, key);
}

function bool(r: Raw, key: string): boolean {
  const v = r[key];
  if (v === undefined) return false;
  if (typeof v !== 'boolean') throw new RangeError(`Backup field ${key} is not true or false`);
  return v;
}

function list<T>(root: Raw, key: keyof typeof BACKUP_LIMITS, label: string, parse: (r: Raw) => T): T[] {
  const value = root[key];
  if (!Array.isArray(value)) throw new RangeError('Backup is incomplete');
  if (value.length > BACKUP_LIMITS[key]) throw new RangeError('Backup is too large');
  const parsed = value.map((v) => parse(asRecord(v, label)));
  const ids = new Set(parsed.map((p) => (p as { id: string }).id));
  if (ids.size !== parsed.length) throw new RangeError(`Backup has duplicate ${label.toLowerCase()} records`);
  return parsed;
}

function linked(children: readonly { vesselId?: string; itemId?: string }[], parents: ReadonlySet<string>, key: 'vesselId' | 'itemId', label: string): void {
  if (children.some((c) => !parents.has(c[key] ?? ''))) throw new RangeError(`Backup has ${label} for a missing ${key === 'vesselId' ? 'vessel' : 'service item'}`);
}

/** Validates the whole file — fields, ids, links and meter order — before anything is written. */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a HullLedger backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT) throw new RangeError('This file is not a HullLedger backup');
  if (typeof root.version !== 'number' || !Number.isInteger(root.version)) throw new RangeError('This backup has no version');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of HullLedger');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');

  const vessels: Vessel[] = list(root, 'vessels', 'Vessel', (r) => makeVessel({
    id: str(r, 'id'), name: str(r, 'name'), type: str(r, 'type') as VesselType, registration: str(r, 'registration'),
    notes: str(r, 'notes'), checklistStarted: str(r, 'checklistStarted'),
  }));
  const readings: MeterReading[] = list(root, 'readings', 'Meter reading', (r) => makeReading({
    id: str(r, 'id'), vesselId: str(r, 'vesselId'), date: str(r, 'date'), tenths: num(r, 'tenths'), meterReset: bool(r, 'meterReset'),
  }));
  const items: ServiceItem[] = list(root, 'items', 'Service item', (r) => makeServiceItem({
    id: str(r, 'id'), vesselId: str(r, 'vesselId'), kind: str(r, 'kind') as ServiceKind, label: str(r, 'label'),
    intervalMonths: nullableNum(r, 'intervalMonths'), intervalHours: nullableNum(r, 'intervalHours'), notes: str(r, 'notes'),
  }));
  const entries: ServiceEntry[] = list(root, 'entries', 'Service entry', (r) => makeEntry({
    id: str(r, 'id'), itemId: str(r, 'itemId'), date: str(r, 'date'), tenths: nullableNum(r, 'tenths'),
    meterReset: bool(r, 'meterReset'), doneBy: str(r, 'doneBy') as DoneBy, costMinor: nullableNum(r, 'costMinor'), note: str(r, 'note'),
  }));
  const equipment: EquipmentItem[] = list(root, 'equipment', 'Equipment', (r) => makeEquipment({
    id: str(r, 'id'), vesselId: str(r, 'vesselId'), kind: str(r, 'kind') as EquipmentKind, label: str(r, 'label'),
    expires: str(r, 'expires'), notes: str(r, 'notes'),
  }));
  const checklist: ChecklistItem[] = list(root, 'checklist', 'Checklist', (r) => makeCheckItem({
    id: str(r, 'id'), vesselId: str(r, 'vesselId'), text: str(r, 'text'), position: num(r, 'position'), doneOn: nullableStr(r, 'doneOn'),
  }));

  const vesselIds = new Set(vessels.map((v) => v.id));
  linked(readings, vesselIds, 'vesselId', 'meter readings');
  linked(items, vesselIds, 'vesselId', 'service items');
  linked(equipment, vesselIds, 'vesselId', 'equipment');
  linked(checklist, vesselIds, 'vesselId', 'checklist items');
  linked(entries, new Set(items.map((i) => i.id)), 'itemId', 'service entries');
  const pointIds = new Set([...readings.map((r) => r.id), ...entries.map((e) => e.id)]);
  if (pointIds.size !== readings.length + entries.length) throw new RangeError('Backup reuses an id between readings and services');
  for (const v of vessels) {
    if (findViolation(meterPoints(v.id, readings, entries, items))) {
      throw new RangeError(`Backup has engine hours going backwards for ${v.name} without a meter reset`);
    }
  }
  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, vessels, readings, items, entries, equipment, checklist };
}
