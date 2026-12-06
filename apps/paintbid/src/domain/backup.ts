import {
  DEFAULT_SETTINGS, SURFACES, type AcceptMethod, type Acceptance, type Decline, type Opening, type Paint, type Quote, type Rates, type Room,
  type Settings, type Status, type SurfaceSettings, type Tombstone, type UnitSystem, type VoidRecord,
} from './types.ts';
import { makeOpening, makeQuote, makeSettings, makeTombstone } from './validate.ts';
import { assertNumberIntegrity } from './workflow.ts';

export const BACKUP_FORMAT = 'paintbid-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_QUOTES = 2_000;
export const MAX_BACKUP_ROOMS = 20_000;
export const MAX_BACKUP_TOMBSTONES = 5_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly settings: Settings;
  /** The number the next quote receives. */
  readonly nextNumber: number;
  readonly quotes: readonly Quote[];
  readonly tombstones: readonly Tombstone[];
}

export function makeBackup(settings: Settings, nextNumber: number, quotes: readonly Quote[], tombstones: readonly Tombstone[], now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), settings, nextNumber, quotes, tombstones };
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
  return r[key] === null || r[key] === undefined ? null : num(r, key);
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

function readRates(v: unknown): Rates {
  const r = asRecord(v, 'Rates');
  return { wallsMinor: num(r, 'wallsMinor'), ceilingMinor: num(r, 'ceilingMinor'), trimMinor: num(r, 'trimMinor'), doorMinor: num(r, 'doorMinor'), windowMinor: num(r, 'windowMinor') };
}
function readPaint(v: unknown): Paint {
  const r = asRecord(v, 'Paint');
  return { coverageHundredths: num(r, 'coverageHundredths'), containerPriceMinor: num(r, 'containerPriceMinor'), markupBps: num(r, 'markupBps') };
}
function readSurfaces(v: unknown): SurfaceSettings {
  const r = asRecord(v, 'Surfaces');
  const out = {} as Record<(typeof SURFACES)[number], { on: boolean; coats: number }>;
  for (const s of SURFACES) {
    const one = asRecord(r[s], 'Surface');
    out[s] = { on: bool(one, 'on'), coats: num(one, 'coats') };
  }
  return out;
}
function readOpening(v: unknown): Opening {
  const r = asRecord(v, 'Opening');
  return makeOpening({ id: str(r, 'id'), label: str(r, 'label'), count: num(r, 'count'), areaHundredths: num(r, 'areaHundredths') });
}
function readRoom(v: unknown): Room {
  const r = asRecord(v, 'Room');
  return {
    id: str(r, 'id'), name: str(r, 'name'), lengthH: num(r, 'lengthH'), widthH: num(r, 'widthH'), heightH: num(r, 'heightH'),
    surfaces: readSurfaces(r.surfaces), trimLengthH: nullableNum(r, 'trimLengthH'), doorCount: num(r, 'doorCount'),
    windowCount: num(r, 'windowCount'), openings: list(r, 'openings').map(readOpening), laborMinutes: num(r, 'laborMinutes'),
  };
}

function readAcceptance(v: unknown): Acceptance | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Acceptance record');
  return { name: str(r, 'name'), acceptedOn: str(r, 'acceptedOn'), method: str(r, 'method') as AcceptMethod, note: str(r, 'note') };
}
function readDecline(v: unknown): Decline | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Decline record');
  return { declinedOn: str(r, 'declinedOn'), note: str(r, 'note') };
}
function readVoid(v: unknown): VoidRecord | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Void record');
  return { voidedOn: str(r, 'voidedOn'), reason: str(r, 'reason'), from: str(r, 'from') as VoidRecord['from'] };
}

function readQuote(v: unknown): Quote {
  const r = asRecord(v, 'Quote');
  return makeQuote({
    id: str(r, 'id'), number: num(r, 'number'), prefix: str(r, 'prefix'), customerName: str(r, 'customerName'), phone: str(r, 'phone'),
    address: str(r, 'address'), currency: str(r, 'currency'), unit: str(r, 'unit') as UnitSystem, discountMinor: num(r, 'discountMinor'),
    taxBps: num(r, 'taxBps'), laborMode: bool(r, 'laborMode'), hourlyRateMinor: num(r, 'hourlyRateMinor'), rates: readRates(r.rates),
    paint: readPaint(r.paint), rooms: list(r, 'rooms').map(readRoom), status: str(r, 'status') as Status, createdOn: str(r, 'createdOn'),
    sentOn: nullableStr(r, 'sentOn'), acceptance: readAcceptance(r.acceptance), decline: readDecline(r.decline), voided: readVoid(r.voided),
  });
}

function readSettings(v: unknown): Settings {
  if (v === undefined) return DEFAULT_SETTINGS;
  const r = asRecord(v, 'Settings');
  return makeSettings({
    businessName: str(r, 'businessName'), businessPhone: str(r, 'businessPhone'), businessAddress: str(r, 'businessAddress'),
    prefix: str(r, 'prefix'), terms: str(r, 'terms'), currency: str(r, 'currency'), unit: str(r, 'unit') as UnitSystem,
    defaultCoats: num(r, 'defaultCoats'), rates: readRates(r.rates), paint: readPaint(r.paint), hourlyRateMinor: num(r, 'hourlyRateMinor'),
    setupDone: bool(r, 'setupDone'),
  });
}

/** Validates the whole file, shapes, bounds, duplicates and number rules, before anything is written. */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a PaintBid backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT || typeof root.version !== 'number') throw new RangeError('This file is not a PaintBid backup');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of PaintBid');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');
  const [rawQuotes, rawTombs] = [list(root, 'quotes'), list(root, 'tombstones')];
  if (rawQuotes.length > MAX_BACKUP_QUOTES || rawTombs.length > MAX_BACKUP_TOMBSTONES) throw new RangeError('Backup is too large');
  const roomCount = rawQuotes.reduce<number>((n, q) => n + (Array.isArray((q as Rec | null)?.rooms) ? ((q as Rec).rooms as unknown[]).length : 0), 0);
  if (roomCount > MAX_BACKUP_ROOMS) throw new RangeError('Backup is too large');
  const settings = readSettings(root.settings);
  const quotes = rawQuotes.map(readQuote);
  assertUnique(quotes.map((q) => q.id), 'quotes');
  assertUnique(quotes.flatMap((q) => q.rooms.map((r) => r.id)), 'rooms');
  assertUnique(quotes.flatMap((q) => q.rooms.flatMap((r) => r.openings.map((o) => o.id))), 'openings');
  const tombstones = rawTombs.map((v) => {
    const r = asRecord(v, 'Deleted-draft record');
    return makeTombstone({ number: num(r, 'number'), deletedOn: str(r, 'deletedOn') });
  });
  const nextNumber = num(root, 'nextNumber');
  if (!Number.isInteger(nextNumber) || nextNumber < 1) throw new RangeError('Backup field nextNumber is not valid');
  assertNumberIntegrity(nextNumber, quotes, tombstones);
  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, settings, nextNumber, quotes, tombstones };
}
