import {
  makeInspection, makeItem, makeLine, makeTombstone,
  type EstimateLine, type Inspection, type Item, type Tombstone,
} from '../domain/index.ts';
import type { InspectionRow, ItemRow, LineRow, TombRow } from './schema';

export const INSPECTION_COLS = `id, number, status, created_on, inspected_on, currency, customer_name, phone, year, make, model, plate, vin,
  odometer, odometer_unit, notes, tax_bps`;
export const ITEM_COLS = 'id, inspection_id, position, name, glyph, grade, note';
export const LINE_COLS = `id, inspection_id, item_id, position, description, kind, minutes, rate_minor, qty_hundredths, unit_minor, markup_bps,
  decision, decided_name, decided_on, decided_method, decided_note`;

export const toInspection = (r: InspectionRow): Inspection => makeInspection({
  id: r.id, number: r.number, status: r.status as Inspection['status'], createdOn: r.created_on, inspectedOn: r.inspected_on,
  currency: r.currency, customerName: r.customer_name, phone: r.phone, year: r.year, make: r.make, model: r.model, plate: r.plate,
  vin: r.vin, odometer: r.odometer, odometerUnit: r.odometer_unit as Inspection['odometerUnit'], notes: r.notes, taxBps: r.tax_bps,
});

export const toItem = (r: ItemRow): Item => makeItem({
  id: r.id, inspectionId: r.inspection_id, position: r.position, name: r.name, glyph: r.glyph as Item['glyph'],
  grade: r.grade as Item['grade'], note: r.note,
});

export const toLine = (r: LineRow): EstimateLine => makeLine({
  id: r.id, inspectionId: r.inspection_id, itemId: r.item_id, position: r.position, description: r.description, kind: r.kind as EstimateLine['kind'],
  minutes: r.minutes, rateMinor: r.rate_minor, qtyHundredths: r.qty_hundredths, unitMinor: r.unit_minor, markupBps: r.markup_bps,
  decision: r.decision as EstimateLine['decision'],
  record: r.decided_name !== null && r.decided_on !== null && r.decided_method !== null
    ? { name: r.decided_name, date: r.decided_on, method: r.decided_method as NonNullable<EstimateLine['record']>['method'], note: r.decided_note ?? '' }
    : null,
});

export const toTombstone = (r: TombRow): Tombstone => makeTombstone({ number: r.number, deletedOn: r.deleted_on });

export const INSPECTION_INSERT = `INSERT INTO inspections (${INSPECTION_COLS}, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
export const INSPECTION_UPDATE = `UPDATE inspections SET status=?, inspected_on=?, customer_name=?, phone=?, year=?, make=?, model=?, plate=?, vin=?,
  odometer=?, notes=?, tax_bps=?, updated_at=? WHERE id=?`;
export const ITEM_INSERT = `INSERT INTO items (${ITEM_COLS}) VALUES (?, ?, ?, ?, ?, ?, ?)`;
export const LINE_INSERT = `INSERT INTO estimate_lines (${LINE_COLS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
export const LINE_UPDATE = `UPDATE estimate_lines SET item_id=?, description=?, kind=?, minutes=?, rate_minor=?, qty_hundredths=?, unit_minor=?,
  markup_bps=?, decision=?, decided_name=?, decided_on=?, decided_method=?, decided_note=? WHERE id=?`;

export const inspectionParams = (i: Inspection, now: string): (string | number | null)[] => [
  i.id, i.number, i.status, i.createdOn, i.inspectedOn, i.currency, i.customerName, i.phone, i.year, i.make, i.model, i.plate, i.vin,
  i.odometer, i.odometerUnit, i.notes, i.taxBps, now,
];
export const inspectionUpdateParams = (i: Inspection, now: string): (string | number | null)[] => [
  i.status, i.inspectedOn, i.customerName, i.phone, i.year, i.make, i.model, i.plate, i.vin, i.odometer, i.notes, i.taxBps, now, i.id,
];
export const itemParams = (i: Item): (string | number)[] => [i.id, i.inspectionId, i.position, i.name, i.glyph, i.grade, i.note];

export const lineParams = (l: EstimateLine): (string | number | null)[] => [
  l.id, l.inspectionId, l.itemId, l.position, l.description, l.kind, l.minutes, l.rateMinor, l.qtyHundredths, l.unitMinor, l.markupBps,
  l.decision, l.record?.name ?? null, l.record?.date ?? null, l.record?.method ?? null, l.record?.note ?? null,
];
export const lineUpdateParams = (l: EstimateLine): (string | number | null)[] => [
  l.itemId, l.description, l.kind, l.minutes, l.rateMinor, l.qtyHundredths, l.unitMinor, l.markupBps, l.decision,
  l.record?.name ?? null, l.record?.date ?? null, l.record?.method ?? null, l.record?.note ?? null, l.id,
];
