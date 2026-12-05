/** JSON backup: made from the whole collection, validated as a whole before anything is written. */
import { makeSections, makeTemplate, flattenItems } from './checklist.ts';
import { deficiencyId, makeInspection, makeResult } from './inspection.ts';
import { makeSite } from './site.ts';
import { assertDateKey } from './dates.ts';
import { cleanText } from './text.ts';
import {
  MAX_NOTE, SEVERITIES, type ChecklistSection, type Deficiency, type Inspection, type ItemResult, type Severity, type Site, type Template,
} from './types.ts';

export const BACKUP_FORMAT = 'flarecheck-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_SITES = 500;
export const MAX_BACKUP_TEMPLATES = 100;
export const MAX_BACKUP_INSPECTIONS = 5_000;
export const MAX_BACKUP_RESULTS = 300_000;
export const MAX_BACKUP_DEFICIENCIES = 100_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly sites: readonly Site[];
  readonly templates: readonly Template[];
  readonly inspections: readonly Inspection[];
  readonly results: readonly ItemResult[];
  readonly deficiencies: readonly Deficiency[];
}

export function makeBackup(
  sites: readonly Site[], templates: readonly Template[], inspections: readonly Inspection[],
  results: readonly ItemResult[], deficiencies: readonly Deficiency[], now: Date,
): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), sites, templates, inspections, results, deficiencies };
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

function list(value: unknown, label: string, max: number): unknown[] {
  if (!Array.isArray(value)) throw new RangeError('Backup is incomplete');
  if (value.length > max) throw new RangeError(`Backup has too many ${label}`);
  return value;
}

function assertUnique(ids: readonly string[], label: string): void {
  if (new Set(ids).size !== ids.length) throw new RangeError(`Backup has duplicate ${label}`);
}

/** Parses and validates checklist sections from untrusted JSON (backup files and stored rows). */
export function parseSections(value: unknown): ChecklistSection[] {
  if (!Array.isArray(value)) throw new RangeError('Backup checklist sections are missing');
  return makeSections(value.map((raw) => {
    const s = asRecord(raw, 'Section');
    if (!Array.isArray(s.items)) throw new RangeError('Backup section items are missing');
    return { id: str(s, 'id'), title: str(s, 'title'), items: s.items.map((i) => { const o = asRecord(i, 'Item'); return { id: str(o, 'id'), text: str(o, 'text') }; }) };
  }));
}

const parseSite = (raw: unknown): Site => {
  const r = asRecord(raw, 'Site');
  return makeSite({
    id: str(r, 'id'), name: str(r, 'name'), address: str(r, 'address'), contact: str(r, 'contact'),
    intervalMonths: num(r, 'intervalMonths'), notes: str(r, 'notes'),
  });
};

const parseTemplate = (raw: unknown): Template => {
  const r = asRecord(raw, 'Checklist');
  return makeTemplate({ id: str(r, 'id'), name: str(r, 'name'), sections: parseSections(r.sections) });
};

function parseInspection(raw: unknown): Inspection {
  const r = asRecord(raw, 'Inspection');
  const status = str(r, 'status');
  if (status !== 'draft' && status !== 'finished') throw new RangeError('Inspection status is not valid');
  return makeInspection({
    id: str(r, 'id'), siteId: str(r, 'siteId'), templateName: str(r, 'templateName'), sections: parseSections(r.sections),
    date: str(r, 'date'), inspector: str(r, 'inspector'), status, finishedOn: nullableStr(r, 'finishedOn'),
  });
}

function parseResult(raw: unknown): ItemResult {
  const r = asRecord(raw, 'Result');
  const result = str(r, 'result');
  if (result !== 'pass' && result !== 'deficient' && result !== 'na') throw new RangeError('Result is not valid');
  const severity = nullableStr(r, 'severity');
  if (severity !== null && !SEVERITIES.includes(severity as Severity)) throw new RangeError('Severity is not valid');
  return makeResult({
    inspectionId: str(r, 'inspectionId'), itemKey: str(r, 'itemKey'), result, severity: severity as Severity | null, note: str(r, 'note'),
  });
}

function parseDeficiency(raw: unknown): Deficiency {
  const r = asRecord(raw, 'Deficiency');
  const severity = str(r, 'severity');
  if (!SEVERITIES.includes(severity as Severity)) throw new RangeError('Severity is not valid');
  const correctedOn = nullableStr(r, 'correctedOn');
  return {
    id: cleanText(str(r, 'id'), 200, 'Deficiency id', true), siteId: str(r, 'siteId'), inspectionId: str(r, 'inspectionId'),
    itemKey: str(r, 'itemKey'), sectionTitle: cleanText(str(r, 'sectionTitle'), 80, 'Section'),
    itemText: cleanText(str(r, 'itemText'), 200, 'Item', true), severity: severity as Severity,
    note: cleanText(str(r, 'note'), MAX_NOTE, 'Note'), foundOn: assertDateKey(str(r, 'foundOn')),
    correctedOn: correctedOn === null ? null : assertDateKey(correctedOn), correctionNote: cleanText(str(r, 'correctionNote'), MAX_NOTE, 'Correction note'),
  };
}

function checkLinks(b: Pick<Backup, 'sites' | 'inspections' | 'results' | 'deficiencies'>): void {
  const siteIds = new Set(b.sites.map((s) => s.id));
  const byId = new Map(b.inspections.map((i) => [i.id, i]));
  for (const i of b.inspections) if (!siteIds.has(i.siteId)) throw new RangeError('An inspection refers to a site that is not in the backup');
  const resultKeys = new Map<string, ItemResult>();
  for (const r of b.results) {
    const insp = byId.get(r.inspectionId);
    if (!insp) throw new RangeError('A result refers to an inspection that is not in the backup');
    if (!flattenItems(insp.sections).some((item) => item.key === r.itemKey)) throw new RangeError('A result refers to an item that is not on its checklist');
    resultKeys.set(deficiencyId(r.inspectionId, r.itemKey), r);
  }
  const defIds = new Set<string>();
  for (const d of b.deficiencies) {
    const insp = byId.get(d.inspectionId);
    const result = resultKeys.get(deficiencyId(d.inspectionId, d.itemKey));
    if (!insp || insp.status !== 'finished') throw new RangeError('A deficiency must belong to a finished inspection');
    if (insp.siteId !== d.siteId) throw new RangeError('A deficiency refers to the wrong site');
    if (!result || result.result !== 'deficient' || result.severity !== d.severity) throw new RangeError('A deficiency does not match its inspection result');
    if (d.id !== deficiencyId(d.inspectionId, d.itemKey) || d.foundOn !== insp.date) throw new RangeError('A deficiency does not match its inspection');
    if (d.correctedOn !== null && d.correctedOn < d.foundOn) throw new RangeError('A deficiency was corrected before it was found');
    defIds.add(d.id);
  }
  for (const [key, r] of resultKeys) {
    if (r.result === 'deficient' && byId.get(r.inspectionId)?.status === 'finished' && !defIds.has(key)) {
      throw new RangeError('A finished inspection is missing a deficiency');
    }
  }
}

/** Validates the whole backup (shapes, bounds, ids, links, and finished-inspection consistency) before anything is written. */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { throw new RangeError('This file is not a FlareCheck backup'); }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT || typeof root.version !== 'number') throw new RangeError('This file is not a FlareCheck backup');
  if (root.version > BACKUP_VERSION) throw new RangeError('This backup was made by a newer version of FlareCheck');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');
  const sites = list(root.sites, 'sites', MAX_BACKUP_SITES).map(parseSite);
  const templates = list(root.templates, 'checklists', MAX_BACKUP_TEMPLATES).map(parseTemplate);
  const inspections = list(root.inspections, 'inspections', MAX_BACKUP_INSPECTIONS).map(parseInspection);
  const results = list(root.results, 'results', MAX_BACKUP_RESULTS).map(parseResult);
  const deficiencies = list(root.deficiencies, 'deficiencies', MAX_BACKUP_DEFICIENCIES).map(parseDeficiency);
  assertUnique(sites.map((s) => s.id), 'site ids');
  assertUnique(templates.map((t) => t.id), 'checklist ids');
  assertUnique(inspections.map((i) => i.id), 'inspection ids');
  assertUnique(results.map((r) => deficiencyId(r.inspectionId, r.itemKey)), 'results');
  assertUnique(deficiencies.map((d) => d.id), 'deficiency ids');
  checkLinks({ sites, inspections, results, deficiencies });
  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, sites, templates, inspections, results, deficiencies };
}
