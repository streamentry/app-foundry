import { assertNumberIntegrity } from './inspection.ts';
import {
  DEFAULT_SETTINGS, PRICEABLE, type DecisionRecord, type EstimateLine, type Inspection, type Item, type Settings, type Tombstone,
} from './types.ts';
import { makeInspection, makeItem, makeLine, makeSettings, makeTombstone, MAX_NUMBER } from './validate.ts';

export const BACKUP_FORMAT = 'liftsheet-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_INSPECTIONS = 2_000;
export const MAX_BACKUP_ITEMS = 40_000;
export const MAX_BACKUP_LINES = 20_000;
export const MAX_BACKUP_TOMBSTONES = 5_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly settings: Settings;
  readonly nextNumber: number;
  readonly inspections: readonly Inspection[];
  readonly items: readonly Item[];
  readonly lines: readonly EstimateLine[];
  readonly tombstones: readonly Tombstone[];
}

export function makeBackup(
  settings: Settings, nextNumber: number, inspections: readonly Inspection[], items: readonly Item[], lines: readonly EstimateLine[],
  tombstones: readonly Tombstone[], now: Date,
): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), settings, nextNumber, inspections, items, lines, tombstones };
}

type Rec = Record<string, unknown>;

function asRecord(value: unknown, label: string): Rec {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Rec;
}
function str(r: Rec, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}
function nullableStr(r: Rec, key: string): string | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is not text`);
  return v;
}
function num(r: Rec, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}
function nullableNum(r: Rec, key: string): number | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}
function list(r: Rec, key: string): unknown[] {
  const v = r[key];
  if (!Array.isArray(v)) throw new RangeError('Backup is incomplete');
  return v;
}
function assertUnique(ids: readonly string[], label: string): void {
  if (new Set(ids).size !== ids.length) throw new RangeError(`Backup has duplicate ${label}`);
}

function readInspection(v: unknown): Inspection {
  const r = asRecord(v, 'Inspection');
  return makeInspection({
    id: str(r, 'id'), number: num(r, 'number'), status: str(r, 'status') as Inspection['status'], createdOn: str(r, 'createdOn'),
    inspectedOn: str(r, 'inspectedOn'), currency: str(r, 'currency'), customerName: str(r, 'customerName'), phone: str(r, 'phone'),
    year: nullableNum(r, 'year'), make: str(r, 'make'), model: str(r, 'model'), plate: str(r, 'plate'), vin: str(r, 'vin'),
    odometer: nullableNum(r, 'odometer'), odometerUnit: str(r, 'odometerUnit') as Inspection['odometerUnit'], notes: str(r, 'notes'),
    taxBps: num(r, 'taxBps'),
  });
}

function readItem(v: unknown): Item {
  const r = asRecord(v, 'System');
  return makeItem({
    id: str(r, 'id'), inspectionId: str(r, 'inspectionId'), position: num(r, 'position'), name: str(r, 'name'),
    glyph: str(r, 'glyph') as Item['glyph'], grade: str(r, 'grade') as Item['grade'], note: str(r, 'note'),
  });
}

function readRecord(v: unknown): DecisionRecord | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Decision record');
  return { name: str(r, 'name'), date: str(r, 'date'), method: str(r, 'method') as DecisionRecord['method'], note: str(r, 'note') };
}

function readLine(v: unknown): EstimateLine {
  const r = asRecord(v, 'Estimate line');
  return makeLine({
    id: str(r, 'id'), inspectionId: str(r, 'inspectionId'), itemId: nullableStr(r, 'itemId'), position: num(r, 'position'),
    description: str(r, 'description'), kind: str(r, 'kind') as EstimateLine['kind'], minutes: num(r, 'minutes'), rateMinor: num(r, 'rateMinor'),
    qtyHundredths: num(r, 'qtyHundredths'), unitMinor: num(r, 'unitMinor'), markupBps: num(r, 'markupBps'),
    decision: str(r, 'decision') as EstimateLine['decision'], record: readRecord(r.record),
  });
}

function readSettings(v: unknown): Settings {
  if (v === undefined) return DEFAULT_SETTINGS;
  const r = asRecord(v, 'Settings');
  return makeSettings({
    businessName: str(r, 'businessName'), businessContact: str(r, 'businessContact'), laborRateMinor: num(r, 'laborRateMinor'),
    defaultMarkupBps: num(r, 'defaultMarkupBps'), currency: str(r, 'currency'), odometerUnit: str(r, 'odometerUnit') as Settings['odometerUnit'],
    onboarded: r.onboarded === true,
  });
}

/** Links between records: every system and line belongs to a real inspection, and a line prices a WATCH or FIX system of its own inspection. */
function assertLinks(inspections: readonly Inspection[], items: readonly Item[], lines: readonly EstimateLine[]): void {
  const ids = new Set(inspections.map((i) => i.id));
  if (items.some((i) => !ids.has(i.inspectionId))) throw new RangeError('Backup has systems for a missing inspection');
  if (lines.some((l) => !ids.has(l.inspectionId))) throw new RangeError('Backup has estimate lines for a missing inspection');
  const byId = new Map(items.map((i) => [i.id, i] as const));
  for (const l of lines) {
    if (l.itemId === null) continue;
    const item = byId.get(l.itemId);
    if (!item) throw new RangeError('Backup has an estimate line for a missing system');
    if (item.inspectionId !== l.inspectionId) throw new RangeError('Backup has an estimate line under another inspection’s system');
    if (!PRICEABLE.includes(item.grade)) throw new RangeError('Backup has an estimate line on a system graded OK or not graded');
  }
}

/** Validates the whole file, shapes, bounds, links and number rules, before anything is written. */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a LiftSheet backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT || typeof root.version !== 'number') throw new RangeError('This file is not a LiftSheet backup');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of LiftSheet');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');
  const [rawIns, rawItems, rawLines, rawTombs] = [list(root, 'inspections'), list(root, 'items'), list(root, 'lines'), list(root, 'tombstones')];
  if (rawIns.length > MAX_BACKUP_INSPECTIONS || rawItems.length > MAX_BACKUP_ITEMS || rawLines.length > MAX_BACKUP_LINES || rawTombs.length > MAX_BACKUP_TOMBSTONES) {
    throw new RangeError('Backup is too large');
  }
  const nextNumber = num(root, 'nextNumber');
  if (!Number.isSafeInteger(nextNumber) || nextNumber < 1 || nextNumber > MAX_NUMBER + 1) throw new RangeError('Backup number counter is not valid');
  const inspections = rawIns.map(readInspection);
  assertUnique(inspections.map((i) => i.id), 'inspections');
  const items = rawItems.map(readItem);
  assertUnique(items.map((i) => i.id), 'systems');
  const lines = rawLines.map(readLine);
  assertUnique(lines.map((l) => l.id), 'estimate lines');
  const tombstones = rawTombs.map((t) => { const r = asRecord(t, 'Deleted number'); return makeTombstone({ number: num(r, 'number'), deletedOn: str(r, 'deletedOn') }); });
  assertLinks(inspections, items, lines);
  assertNumberIntegrity(nextNumber, inspections, tombstones);
  const settings = readSettings(root.settings);
  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, settings, nextNumber, inspections, items, lines, tombstones };
}
