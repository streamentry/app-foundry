/**
 * Acrefolio domain: property systems (septic, well, propane…) and their dated service history.
 * Pure functions only. Acrefolio records what the owner enters; it never gives water-safety,
 * health or code-compliance advice and never invents service intervals.
 */

export type DateKey = string;

export const SYSTEM_KINDS = ['septic', 'well', 'propane', 'generator', 'sump', 'softener', 'other'] as const;
export type SystemKind = (typeof SYSTEM_KINDS)[number];

export const SYSTEM_LABELS: Readonly<Record<SystemKind, string>> = {
  septic: 'Septic',
  well: 'Private well',
  propane: 'Propane',
  generator: 'Generator',
  sump: 'Sump pump',
  softener: 'Water softener',
  other: 'Other',
};

export const WORK_KINDS = ['pumped', 'inspected', 'tested', 'repaired', 'serviced', 'other'] as const;
export type WorkKind = (typeof WORK_KINDS)[number];

export const WORK_LABELS: Readonly<Record<WorkKind, string>> = {
  pumped: 'Pumped',
  inspected: 'Inspected',
  tested: 'Tested',
  repaired: 'Repaired',
  serviced: 'Serviced',
  other: 'Other',
};

export interface PropertySystem {
  readonly id: string;
  readonly name: string;
  readonly kind: SystemKind;
  /** Owner-chosen repeat interval in whole months, or null when not repeating. */
  readonly intervalMonths: number | null;
  /** Owner-entered next due date; wins over the interval until a service is logged on or after it. */
  readonly dueOverride: DateKey | null;
  readonly notes: string;
}

export interface ServiceEntry {
  readonly id: string;
  readonly systemId: string;
  readonly date: DateKey;
  readonly work: WorkKind;
  readonly contractor: string;
  /** Integer minor units (cents) in the owner's own currency, or null. */
  readonly costMinor: number | null;
  readonly note: string;
}

export type DueStatus = 'overdue' | 'soon' | 'scheduled' | 'unscheduled';

export const DUE_SOON_DAYS = 30;
export const MAX_NAME = 60;
export const MAX_TEXT = 500;
export const MAX_INTERVAL_MONTHS = 240;
export const MAX_COST_MINOR = 100_000_000_00;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function assertDateKey(value: string): DateKey {
  const m = DATE_RE.exec(value);
  if (!m) throw new RangeError('Dates must look like 2026-12-04');
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (y < 1900 || y > 2200 || probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) {
    throw new RangeError('That date does not exist');
  }
  return value;
}

export function dateKey(date: Date): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromDateKey(key: DateKey): Date {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 12);
}

/** Calendar-month addition that clamps to the month's last day (Jan 31 + 1 → Feb 28/29). */
export function addMonths(key: DateKey, months: number): DateKey {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  const targetIndex = (m - 1) + months;
  const ty = y + Math.floor(targetIndex / 12);
  const tm = ((targetIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  return `${ty}-${String(tm + 1).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
}

function utcDay(key: DateKey): number {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d);
}

/** Whole calendar days from `from` to `to` (negative when `to` is earlier). DST-safe. */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((utcDay(to) - utcDay(from)) / 86_400_000);
}

function cleanText(value: string, max: number, label: string, required = false): string {
  // eslint-disable-next-line no-control-regex -- strip invisible control characters from user text
  const trimmed = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (required && !trimmed) throw new RangeError(`${label} is required`);
  if (trimmed.length > max) throw new RangeError(`${label} must be ${max} characters or fewer`);
  return trimmed;
}

export function makeSystem(input: PropertySystem): PropertySystem {
  if (!input.id) throw new RangeError('Missing id');
  if (!SYSTEM_KINDS.includes(input.kind)) throw new RangeError('Unknown system type');
  const interval = input.intervalMonths;
  if (interval !== null && (!Number.isInteger(interval) || interval < 1 || interval > MAX_INTERVAL_MONTHS)) {
    throw new RangeError(`Repeat interval must be 1–${MAX_INTERVAL_MONTHS} months`);
  }
  return {
    id: input.id,
    name: cleanText(input.name, MAX_NAME, 'Name', true),
    kind: input.kind,
    intervalMonths: interval,
    dueOverride: input.dueOverride ? assertDateKey(input.dueOverride) : null,
    notes: cleanText(input.notes, MAX_TEXT, 'Notes'),
  };
}

export function makeEntry(input: ServiceEntry): ServiceEntry {
  if (!input.id || !input.systemId) throw new RangeError('Missing id');
  if (!WORK_KINDS.includes(input.work)) throw new RangeError('Unknown work type');
  const cost = input.costMinor;
  if (cost !== null && (!Number.isSafeInteger(cost) || cost < 0 || cost > MAX_COST_MINOR)) {
    throw new RangeError('Cost must be a positive amount');
  }
  return {
    id: input.id,
    systemId: input.systemId,
    date: assertDateKey(input.date),
    work: input.work,
    contractor: cleanText(input.contractor, MAX_NAME, 'Contractor'),
    costMinor: cost,
    note: cleanText(input.note, MAX_TEXT, 'Note'),
  };
}

/** Strict money parsing into integer minor units. Accepts "120", "120.5", "1,250.00". */
export function parseMoney(text: string): number | null {
  const raw = text.trim();
  if (!raw) return null;
  if (!/^\d{1,3}(,\d{3})*(\.\d{1,2})?$|^\d+(\.\d{1,2})?$/.test(raw)) {
    throw new RangeError('Enter a cost like 350 or 1,250.00');
  }
  const [whole, frac = ''] = raw.replace(/,/g, '').split('.') as [string, string?];
  const minor = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (!Number.isSafeInteger(minor) || minor > MAX_COST_MINOR) throw new RangeError('That cost is too large');
  return minor;
}

export function formatMoney(minor: number | null): string {
  if (minor === null) return '';
  const whole = Math.floor(minor / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${whole}.${String(minor % 100).padStart(2, '0')}`;
}

export function sortEntries(entries: readonly ServiceEntry[]): ServiceEntry[] {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export function lastService(systemId: string, entries: readonly ServiceEntry[]): ServiceEntry | null {
  return sortEntries(entries.filter((e) => e.systemId === systemId))[0] ?? null;
}

/** True when a set due date has been satisfied by a service logged on or after it. */
export function isDueOverrideSatisfied(system: PropertySystem, entries: readonly ServiceEntry[]): boolean {
  if (!system.dueOverride) return false;
  const last = lastService(system.id, entries);
  return last !== null && last.date >= system.dueOverride;
}

export function nextDue(system: PropertySystem, entries: readonly ServiceEntry[]): DateKey | null {
  const last = lastService(system.id, entries);
  if (system.dueOverride && !isDueOverrideSatisfied(system, entries)) return system.dueOverride;
  if (system.intervalMonths === null) return null;
  return last ? addMonths(last.date, system.intervalMonths) : null;
}

export function dueStatus(due: DateKey | null, today: DateKey): DueStatus {
  if (!due) return 'unscheduled';
  const days = daysBetween(today, due);
  if (days < 0) return 'overdue';
  if (days <= DUE_SOON_DAYS) return 'soon';
  return 'scheduled';
}

export interface SystemSummary {
  readonly system: PropertySystem;
  readonly last: ServiceEntry | null;
  readonly due: DateKey | null;
  readonly status: DueStatus;
  readonly daysUntilDue: number | null;
  readonly entryCount: number;
  readonly spentMinor: number;
}

const STATUS_ORDER: Readonly<Record<DueStatus, number>> = { overdue: 0, soon: 1, scheduled: 2, unscheduled: 3 };

export function summarize(systems: readonly PropertySystem[], entries: readonly ServiceEntry[], today: DateKey): SystemSummary[] {
  return systems
    .map((system) => {
      const own = entries.filter((e) => e.systemId === system.id);
      const due = nextDue(system, own);
      return {
        system,
        last: lastService(system.id, own),
        due,
        status: dueStatus(due, today),
        daysUntilDue: due ? daysBetween(today, due) : null,
        entryCount: own.length,
        spentMinor: own.reduce((sum, e) => sum + (e.costMinor ?? 0), 0),
      };
    })
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
      || (a.due ?? '9999').localeCompare(b.due ?? '9999')
      || a.system.name.localeCompare(b.system.name));
}

/** One-line summary of what a backup holds, for the restore confirmation. */
export function describeBackup(backup: Pick<Backup, 'systems' | 'entries' | 'exportedAt'>): string {
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const base = `${plural(backup.systems.length, 'system')} and ${plural(backup.entries.length, 'service')}`;
  const day = backup.exportedAt.slice(0, 10);
  return DATE_RE.test(day) ? `${base}, saved ${day}` : base;
}

export function describeDue(summary: Pick<SystemSummary, 'status' | 'daysUntilDue'>): string {
  const d = summary.daysUntilDue;
  switch (summary.status) {
    case 'overdue': return d === -1 ? 'Overdue by 1 day' : `Overdue by ${Math.abs(d ?? 0)} days`;
    case 'soon': return d === 0 ? 'Due today' : d === 1 ? 'Due tomorrow' : `Due in ${d} days`;
    case 'scheduled': return `Due in ${d} days`;
    case 'unscheduled': return 'No due date set';
  }
}

/** CSV with spreadsheet formula-injection protection. */
function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export function toCSV(systems: readonly PropertySystem[], entries: readonly ServiceEntry[]): string {
  const byId = new Map(systems.map((s) => [s.id, s]));
  const rows = [['System', 'Type', 'Date', 'Work', 'Contractor', 'Cost', 'Note']];
  for (const e of sortEntries(entries)) {
    const s = byId.get(e.systemId);
    if (!s) continue;
    rows.push([s.name, SYSTEM_LABELS[s.kind], e.date, WORK_LABELS[e.work], e.contractor, formatMoney(e.costMinor), e.note]);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export const BACKUP_FORMAT = 'acrefolio-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_SYSTEMS = 500;
export const MAX_BACKUP_ENTRIES = 20_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly systems: readonly PropertySystem[];
  readonly entries: readonly ServiceEntry[];
}

export function makeBackup(systems: readonly PropertySystem[], entries: readonly ServiceEntry[], now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), systems, entries };
}

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Record<string, unknown>;
}

function str(r: Record<string, unknown>, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}

function nullableNumber(r: Record<string, unknown>, key: string): number | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

/** Validates the entire backup, including ids and links, before anything is written. */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not an Acrefolio backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT) throw new RangeError('This file is not an Acrefolio backup');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of Acrefolio');
  if (!Array.isArray(root.systems) || !Array.isArray(root.entries)) throw new RangeError('Backup is incomplete');
  if (root.systems.length > MAX_BACKUP_SYSTEMS || root.entries.length > MAX_BACKUP_ENTRIES) throw new RangeError('Backup is too large');
  const systems = root.systems.map((v) => {
    const r = asRecord(v, 'System');
    const dueOverride = r.dueOverride === null || r.dueOverride === undefined ? null : str(r, 'dueOverride');
    return makeSystem({
      id: str(r, 'id'), name: str(r, 'name'), kind: str(r, 'kind') as SystemKind,
      intervalMonths: nullableNumber(r, 'intervalMonths'), dueOverride, notes: str(r, 'notes'),
    });
  });
  const systemIds = new Set(systems.map((s) => s.id));
  if (systemIds.size !== systems.length) throw new RangeError('Backup has duplicate systems');
  const entries = root.entries.map((v) => {
    const r = asRecord(v, 'Service entry');
    return makeEntry({
      id: str(r, 'id'), systemId: str(r, 'systemId'), date: str(r, 'date'), work: str(r, 'work') as WorkKind,
      contractor: str(r, 'contractor'), costMinor: nullableNumber(r, 'costMinor'), note: str(r, 'note'),
    });
  });
  if (new Set(entries.map((e) => e.id)).size !== entries.length) throw new RangeError('Backup has duplicate service entries');
  if (entries.some((e) => !systemIds.has(e.systemId))) throw new RangeError('Backup has service entries for a missing system');
  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, systems, entries };
}

export function newId(prefix: string, now = Date.now(), random = Math.random): string {
  return `${prefix}_${now.toString(36)}${Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0')}`;
}
