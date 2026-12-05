import * as SQLite from 'expo-sqlite';
import { parseSections, type Backup } from '../domain/backup.ts';
import { makeTemplate, STARTER_TEMPLATE } from '../domain/checklist.ts';
import {
  assertEditable, finishInspection as finishDomain, makeInspection, makeResult, type Finished,
} from '../domain/inspection.ts';
import { makeSite } from '../domain/site.ts';
import type {
  Deficiency, Inspection, InspectionHead, InspectionStatus, ItemResult, ResultValue, Severity, Site, Template,
} from '../domain/types.ts';

type SiteRow = { id: string; name: string; address: string; contact: string; interval_months: number; notes: string };
type TemplateRow = { id: string; name: string; sections_json: string };
type HeadRow = { id: string; site_id: string; template_name: string; date: string; inspector: string; status: InspectionStatus; finished_on: string | null };
type InspectionRow = HeadRow & { sections_json: string };
type ResultRow = { inspection_id: string; item_key: string; result: ResultValue; severity: Severity | null; note: string };
type DeficiencyRow = {
  id: string; site_id: string; inspection_id: string; item_key: string; section_title: string; item_text: string;
  severity: Severity; note: string; found_on: string; corrected_on: string | null; correction_note: string;
};

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS sites (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, address TEXT NOT NULL DEFAULT '', contact TEXT NOT NULL DEFAULT '',
    interval_months INTEGER NOT NULL CHECK (interval_months BETWEEN 1 AND 120), notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS templates (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, sections_json TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS inspections (
    id TEXT PRIMARY KEY NOT NULL, site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    template_name TEXT NOT NULL, sections_json TEXT NOT NULL, date TEXT NOT NULL, inspector TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL CHECK (status IN ('draft', 'finished')), finished_on TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS inspections_by_site ON inspections(site_id, date);
  CREATE TABLE IF NOT EXISTS results (
    inspection_id TEXT NOT NULL REFERENCES inspections(id) ON DELETE CASCADE, item_key TEXT NOT NULL,
    result TEXT NOT NULL CHECK (result IN ('pass', 'deficient', 'na')),
    severity TEXT CHECK (severity IS NULL OR severity IN ('minor', 'major', 'critical')),
    note TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL, PRIMARY KEY (inspection_id, item_key)
  );
  CREATE TABLE IF NOT EXISTS deficiencies (
    id TEXT PRIMARY KEY NOT NULL, site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    inspection_id TEXT NOT NULL REFERENCES inspections(id) ON DELETE CASCADE, item_key TEXT NOT NULL,
    section_title TEXT NOT NULL, item_text TEXT NOT NULL, severity TEXT NOT NULL CHECK (severity IN ('minor', 'major', 'critical')),
    note TEXT NOT NULL DEFAULT '', found_on TEXT NOT NULL, corrected_on TEXT, correction_note TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS deficiencies_by_site ON deficiencies(site_id, corrected_on);
  CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  PRAGMA user_version = 1;
`;

const TEMPLATE_UPSERT = `INSERT INTO templates (id, name, sections_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET name=excluded.name, sections_json=excluded.sections_json, updated_at=excluded.updated_at`;

async function initialize(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('flarecheck.db');
  await db.execAsync(SCHEMA);
  const seeded = await db.getFirstAsync<{ value: string }>("SELECT value FROM preferences WHERE key = 'starter-seeded'");
  if (!seeded) {
    const now = new Date().toISOString();
    const t = makeTemplate(STARTER_TEMPLATE);
    await db.runAsync(TEMPLATE_UPSERT, [t.id, t.name, JSON.stringify(t.sections), now, now]);
    await db.runAsync("INSERT INTO preferences (key, value) VALUES ('starter-seeded', 'true')");
  }
  return db;
}

function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = initialize().catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

const toSite = (r: SiteRow): Site => makeSite({
  id: r.id, name: r.name, address: r.address, contact: r.contact, intervalMonths: r.interval_months, notes: r.notes,
});
const toTemplate = (r: TemplateRow): Template => makeTemplate({ id: r.id, name: r.name, sections: parseSections(JSON.parse(r.sections_json) as unknown) });
const toHead = (r: HeadRow): InspectionHead => ({
  id: r.id, siteId: r.site_id, templateName: r.template_name, date: r.date, inspector: r.inspector, status: r.status, finishedOn: r.finished_on,
});
const toInspection = (r: InspectionRow): Inspection => makeInspection({
  ...toHead(r), sections: parseSections(JSON.parse(r.sections_json) as unknown),
});
const toResult = (r: ResultRow): ItemResult => makeResult({
  inspectionId: r.inspection_id, itemKey: r.item_key, result: r.result, severity: r.severity, note: r.note,
});
const toDeficiency = (r: DeficiencyRow): Deficiency => ({
  id: r.id, siteId: r.site_id, inspectionId: r.inspection_id, itemKey: r.item_key, sectionTitle: r.section_title, itemText: r.item_text,
  severity: r.severity, note: r.note, foundOn: r.found_on, correctedOn: r.corrected_on, correctionNote: r.correction_note,
});

const HEAD_COLUMNS = 'id, site_id, template_name, date, inspector, status, finished_on';
const RESULT_COLUMNS = 'inspection_id, item_key, result, severity, note';
const DEFICIENCY_COLUMNS = 'id, site_id, inspection_id, item_key, section_title, item_text, severity, note, found_on, corrected_on, correction_note';
const DEFICIENCY_INSERT = `INSERT INTO deficiencies (${DEFICIENCY_COLUMNS}, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
const RESULT_INSERT = `INSERT INTO results (${RESULT_COLUMNS}, updated_at) VALUES (?, ?, ?, ?, ?, ?)`;
const INSPECTION_INSERT = `INSERT INTO inspections (id, site_id, template_name, sections_json, date, inspector, status, finished_on, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
const SITE_INSERT = `INSERT INTO sites (id, name, address, contact, interval_months, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

const deficiencyParams = (d: Deficiency, now: string) => [
  d.id, d.siteId, d.inspectionId, d.itemKey, d.sectionTitle, d.itemText, d.severity, d.note, d.foundOn, d.correctedOn, d.correctionNote, now,
];
const inspectionParams = (i: Inspection, now: string) => [
  i.id, i.siteId, i.templateName, JSON.stringify(i.sections), i.date, i.inspector, i.status, i.finishedOn, now, now,
];

export async function listSites(): Promise<Site[]> {
  const db = await getDB();
  return (await db.getAllAsync<SiteRow>('SELECT id, name, address, contact, interval_months, notes FROM sites ORDER BY name COLLATE NOCASE ASC')).map(toSite);
}

export async function listTemplates(): Promise<Template[]> {
  const db = await getDB();
  return (await db.getAllAsync<TemplateRow>('SELECT id, name, sections_json FROM templates ORDER BY created_at ASC, name ASC')).map(toTemplate);
}

export async function listInspectionHeads(): Promise<InspectionHead[]> {
  const db = await getDB();
  return (await db.getAllAsync<HeadRow>(`SELECT ${HEAD_COLUMNS} FROM inspections ORDER BY date DESC, id DESC`)).map(toHead);
}

export async function listDeficiencies(): Promise<Deficiency[]> {
  const db = await getDB();
  return (await db.getAllAsync<DeficiencyRow>(`SELECT ${DEFICIENCY_COLUMNS} FROM deficiencies ORDER BY found_on ASC, id ASC`)).map(toDeficiency);
}

/** Number of answered items per draft inspection, for the "12 of 30 answered" lines on home and site screens. */
export async function draftAnswerCounts(): Promise<Record<string, number>> {
  const db = await getDB();
  const rows = await db.getAllAsync<{ inspection_id: string; n: number }>(
    "SELECT r.inspection_id, COUNT(*) AS n FROM results r JOIN inspections i ON i.id = r.inspection_id WHERE i.status = 'draft' GROUP BY r.inspection_id",
  );
  return Object.fromEntries(rows.map((r) => [r.inspection_id, r.n]));
}

export async function getInspection(id: string): Promise<Inspection | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<InspectionRow>(`SELECT ${HEAD_COLUMNS}, sections_json FROM inspections WHERE id = ?`, [id]);
  return row ? toInspection(row) : null;
}

export async function listResults(inspectionId: string): Promise<ItemResult[]> {
  const db = await getDB();
  return (await db.getAllAsync<ResultRow>(`SELECT ${RESULT_COLUMNS} FROM results WHERE inspection_id = ?`, [inspectionId])).map(toResult);
}

export async function saveSite(site: Site): Promise<void> {
  const s = makeSite(site);
  const db = await getDB();
  const now = new Date().toISOString();
  await db.runAsync(
    `${SITE_INSERT} ON CONFLICT(id) DO UPDATE SET name=excluded.name, address=excluded.address, contact=excluded.contact,
      interval_months=excluded.interval_months, notes=excluded.notes, updated_at=excluded.updated_at`,
    [s.id, s.name, s.address, s.contact, s.intervalMonths, s.notes, now, now],
  );
}

/** Deletes a site and, via cascade, its inspections, results and deficiencies. Callers must confirm first. */
export async function deleteSite(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM sites WHERE id = ?', [id]);
}

export async function saveTemplate(template: Template): Promise<void> {
  const t = makeTemplate(template);
  const db = await getDB();
  const now = new Date().toISOString();
  await db.runAsync(TEMPLATE_UPSERT, [t.id, t.name, JSON.stringify(t.sections), now, now]);
}

/** Inspections keep their own snapshot, so deleting a checklist never changes past records. */
export async function deleteTemplate(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM templates WHERE id = ?', [id]);
}

export async function createInspection(inspection: Inspection): Promise<void> {
  const i = makeInspection(inspection);
  if (i.status !== 'draft') throw new RangeError('A new inspection starts as a draft');
  const db = await getDB();
  await db.runAsync(INSPECTION_INSERT, inspectionParams(i, new Date().toISOString()));
}

/** Writes one answer immediately so no answer is ever lost. Refused for finished inspections. */
export async function saveResult(result: ItemResult): Promise<void> {
  const r = makeResult(result);
  const db = await getDB();
  // Items are stored as {"id":"<key>","text":...}; matching that shape cannot hit a section id.
  const probe = `{"id":${JSON.stringify(r.itemKey)},"text":`;
  const row = await db.getFirstAsync<{ status: InspectionStatus; onList: number }>(
    'SELECT status, instr(sections_json, ?) > 0 AS onList FROM inspections WHERE id = ?', [probe, r.inspectionId],
  );
  if (!row) throw new RangeError('This inspection no longer exists');
  assertEditable(row);
  if (!row.onList) throw new RangeError('That item is not on this checklist');
  await db.runAsync(
    `${RESULT_INSERT} ON CONFLICT(inspection_id, item_key) DO UPDATE SET result=excluded.result, severity=excluded.severity,
      note=excluded.note, updated_at=excluded.updated_at`,
    [r.inspectionId, r.itemKey, r.result, r.severity, r.note, new Date().toISOString()],
  );
}

/** Only drafts can be deleted. Callers must confirm first. */
export async function deleteDraft(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync("DELETE FROM inspections WHERE id = ? AND status = 'draft'", [id]);
}

/** Finishes a draft and writes its deficiencies in one transaction. */
export async function finishInspection(id: string, today: string): Promise<Finished> {
  const db = await getDB();
  let finished: Finished | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<InspectionRow>(`SELECT ${HEAD_COLUMNS}, sections_json FROM inspections WHERE id = ?`, [id]);
    if (!row) throw new RangeError('This inspection no longer exists');
    const results = (await txn.getAllAsync<ResultRow>(`SELECT ${RESULT_COLUMNS} FROM results WHERE inspection_id = ?`, [id])).map(toResult);
    const result = finishDomain(toInspection(row), results, today);
    const now = new Date().toISOString();
    await txn.runAsync("UPDATE inspections SET status = 'finished', finished_on = ?, updated_at = ? WHERE id = ? AND status = 'draft'", [today, now, id]);
    for (const d of result.deficiencies) await txn.runAsync(DEFICIENCY_INSERT, deficiencyParams(d, now));
    finished = result;
  });
  if (!finished) throw new RangeError('The inspection could not be finished');
  return finished;
}

/** Records or clears a correction. Nothing else about a deficiency can change. */
export async function saveCorrection(d: Deficiency): Promise<void> {
  const db = await getDB();
  await db.runAsync('UPDATE deficiencies SET corrected_on = ?, correction_note = ?, updated_at = ? WHERE id = ?',
    [d.correctedOn, d.correctionNote, new Date().toISOString(), d.id]);
}

export async function listAllResults(): Promise<ItemResult[]> {
  const db = await getDB();
  return (await db.getAllAsync<ResultRow>(`SELECT ${RESULT_COLUMNS} FROM results`)).map(toResult);
}

export async function listAllInspections(): Promise<Inspection[]> {
  const db = await getDB();
  return (await db.getAllAsync<InspectionRow>(`SELECT ${HEAD_COLUMNS}, sections_json FROM inspections ORDER BY date ASC, id ASC`)).map(toInspection);
}

async function wipe(txn: SQLite.SQLiteDatabase): Promise<void> {
  for (const table of ['deficiencies', 'results', 'inspections', 'templates', 'sites']) await txn.runAsync(`DELETE FROM ${table}`);
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await wipe(txn);
    for (const s of backup.sites) {
      await txn.runAsync(SITE_INSERT, [s.id, s.name, s.address, s.contact, s.intervalMonths, s.notes, now, now]);
    }
    for (const t of backup.templates) await txn.runAsync(TEMPLATE_UPSERT, [t.id, t.name, JSON.stringify(t.sections), now, now]);
    for (const i of backup.inspections) await txn.runAsync(INSPECTION_INSERT, inspectionParams(i, now));
    for (const r of backup.results) await txn.runAsync(RESULT_INSERT, [r.inspectionId, r.itemKey, r.result, r.severity, r.note, now]);
    for (const d of backup.deficiencies) await txn.runAsync(DEFICIENCY_INSERT, deficiencyParams(d, now));
  });
}

/** Removes every record and restores the starter checklist. Callers must confirm twice first. */
export async function deleteAllRecords(): Promise<void> {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await wipe(txn);
    const t = makeTemplate(STARTER_TEMPLATE);
    await txn.runAsync(TEMPLATE_UPSERT, [t.id, t.name, JSON.stringify(t.sections), now, now]);
  });
}

export async function getPreference(key: string): Promise<string | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setPreference(key: string, value: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [key, value]);
}
