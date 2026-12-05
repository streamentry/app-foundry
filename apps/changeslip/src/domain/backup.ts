import { assertNumberIntegrity } from './ledger.ts';
import {
  DEFAULT_SETTINGS, type ApprovalMethod, type ApprovalRecord, type ChangeOrder, type LineItem, type Project, type Reason,
  type RejectionRecord, type Settings, type Status, type Tombstone, type VoidRecord,
} from './types.ts';
import { makeChangeOrder, makeProject, makeSettings, makeTombstone } from './validate.ts';

export const BACKUP_FORMAT = 'changeslip-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_PROJECTS = 500;
export const MAX_BACKUP_COS = 5_000;
export const MAX_BACKUP_TOMBSTONES = 5_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly settings: Settings;
  readonly projects: readonly Project[];
  readonly changeOrders: readonly ChangeOrder[];
  readonly tombstones: readonly Tombstone[];
}

export function makeBackup(
  settings: Settings, projects: readonly Project[], changeOrders: readonly ChangeOrder[], tombstones: readonly Tombstone[], now: Date,
): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), settings, projects, changeOrders, tombstones };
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
function bool(r: Rec, key: string): boolean {
  const v = r[key];
  if (typeof v !== 'boolean') throw new RangeError(`Backup field ${key} is not true or false`);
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

function readLine(v: unknown): LineItem {
  const r = asRecord(v, 'Line item');
  return { id: str(r, 'id'), description: str(r, 'description'), qtyHundredths: num(r, 'qtyHundredths'), unit: str(r, 'unit'), unitPriceMinor: num(r, 'unitPriceMinor') };
}

function readApproval(v: unknown): ApprovalRecord | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Approval record');
  return { approverName: str(r, 'approverName'), approvedOn: str(r, 'approvedOn'), method: str(r, 'method') as ApprovalMethod, note: str(r, 'note') };
}
function readRejection(v: unknown): RejectionRecord | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Rejection record');
  return { rejectedOn: str(r, 'rejectedOn'), note: str(r, 'note') };
}
function readVoid(v: unknown): VoidRecord | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Void record');
  return { voidedOn: str(r, 'voidedOn'), reason: str(r, 'reason'), from: str(r, 'from') as VoidRecord['from'] };
}

function readChangeOrder(v: unknown): ChangeOrder {
  const r = asRecord(v, 'Change order');
  return makeChangeOrder({
    id: str(r, 'id'), projectId: str(r, 'projectId'), number: num(r, 'number'), title: str(r, 'title'),
    description: str(r, 'description'), reason: str(r, 'reason') as Reason, isCredit: bool(r, 'isCredit'),
    timeImpactDays: num(r, 'timeImpactDays'), taxBps: num(r, 'taxBps'), lines: list(r, 'lines').map(readLine),
    status: str(r, 'status') as Status, createdOn: str(r, 'createdOn'), sentOn: nullableStr(r, 'sentOn'),
    approval: readApproval(r.approval), rejection: readRejection(r.rejection), voided: readVoid(r.voided),
  });
}

function readProject(v: unknown): Project {
  const r = asRecord(v, 'Project');
  return makeProject({
    id: str(r, 'id'), name: str(r, 'name'), client: str(r, 'client'), address: str(r, 'address'), currency: str(r, 'currency'),
    originalMinor: num(r, 'originalMinor'), nextNumber: num(r, 'nextNumber'), notes: str(r, 'notes'),
  });
}

function readSettings(v: unknown): Settings {
  if (v === undefined) return DEFAULT_SETTINGS;
  const r = asRecord(v, 'Settings');
  return makeSettings({ businessName: str(r, 'businessName'), businessContact: str(r, 'businessContact'), defaultTaxBps: num(r, 'defaultTaxBps') });
}

/** Whole-collection checks that need every record: links between records and the never-reuse rule. */
function assertCollection(projects: readonly Project[], cos: readonly ChangeOrder[], tombstones: readonly Tombstone[]): void {
  const projectIds = new Set(projects.map((p) => p.id));
  if (cos.some((c) => !projectIds.has(c.projectId))) throw new RangeError('Backup has change orders for a missing project');
  if (tombstones.some((t) => !projectIds.has(t.projectId))) throw new RangeError('Backup has deleted-draft records for a missing project');
  assertUnique(cos.flatMap((c) => c.lines.map((l) => l.id)), 'line items');
  for (const p of projects) assertNumberIntegrity(p, cos, tombstones);
}

/** Validates the whole file, shapes, bounds, links and number rules, before anything is written. */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a ChangeSlip backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT || typeof root.version !== 'number') throw new RangeError('This file is not a ChangeSlip backup');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of ChangeSlip');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');
  const [rawProjects, rawCos, rawTombs] = [list(root, 'projects'), list(root, 'changeOrders'), list(root, 'tombstones')];
  if (rawProjects.length > MAX_BACKUP_PROJECTS || rawCos.length > MAX_BACKUP_COS || rawTombs.length > MAX_BACKUP_TOMBSTONES) {
    throw new RangeError('Backup is too large');
  }
  const settings = readSettings(root.settings);
  const projects = rawProjects.map(readProject);
  assertUnique(projects.map((p) => p.id), 'projects');
  const changeOrders = rawCos.map(readChangeOrder);
  assertUnique(changeOrders.map((c) => c.id), 'change orders');
  const tombstones = rawTombs.map((v) => {
    const r = asRecord(v, 'Deleted-draft record');
    return makeTombstone({ projectId: str(r, 'projectId'), number: num(r, 'number'), deletedOn: str(r, 'deletedOn') });
  });
  assertCollection(projects, changeOrders, tombstones);
  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, settings, projects, changeOrders, tombstones };
}
