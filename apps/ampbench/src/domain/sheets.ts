/**
 * Job sheets: named collections of saved calculations, with text and CSV export and a validated backup.
 * Nothing here knows about storage or the device.
 */
import { KIND_LABELS, VERDICT_TEXT, type Calculation } from './calc.ts';
import { csvCell } from './numbers.ts';
import {
  assertId,
  assertIso,
  asRecord,
  assertUnique,
  str,
  validateCalculation,
} from './validate.ts';

export const MAX_SHEET_NAME = 60;
export const MAX_NOTE = 500;
export const MAX_TITLE = 80;

export interface Sheet {
  readonly id: string;
  readonly name: string;
  readonly note: string;
  readonly createdAt: string;
}

export interface SavedCalculation {
  readonly id: string;
  readonly sheetId: string;
  readonly title: string;
  readonly savedAt: string;
  readonly calculation: Calculation;
}

export function makeSheet(raw: Sheet): Sheet {
  const name = raw.name.trim();
  if (name === '') throw new RangeError('Give the job sheet a name.');
  if (name.length > MAX_SHEET_NAME)
    throw new RangeError(`Keep the sheet name under ${MAX_SHEET_NAME} characters.`);
  const note = raw.note.trim();
  if (note.length > MAX_NOTE) throw new RangeError(`Keep the note under ${MAX_NOTE} characters.`);
  return {
    id: assertId(raw.id, 'Sheet'),
    name,
    note,
    createdAt: assertIso(raw.createdAt, 'Sheet'),
  };
}

export function makeSaved(raw: SavedCalculation): SavedCalculation {
  const title = raw.title.trim();
  if (title === '') throw new RangeError('Give the calculation a title.');
  if (title.length > MAX_TITLE)
    throw new RangeError(`Keep the title under ${MAX_TITLE} characters.`);
  return {
    id: assertId(raw.id, 'Calculation'),
    sheetId: assertId(raw.sheetId, 'Sheet'),
    title,
    savedAt: assertIso(raw.savedAt, 'Calculation'),
    calculation: validateCalculation(raw.calculation),
  };
}

// ───────────────────────── Summaries ─────────────────────────

export interface SheetSummary {
  readonly sheet: Sheet;
  readonly count: number;
  /** Most recent save in the sheet, or the sheet's creation time when it is empty. */
  readonly lastAt: string;
}

/** Sheets with their calculation counts, most recently used first. */
export function summarizeSheets(
  sheets: readonly Sheet[],
  calcs: readonly SavedCalculation[],
): SheetSummary[] {
  return sheets
    .map((sheet) => {
      const own = calcs.filter((c) => c.sheetId === sheet.id);
      const lastAt = own.reduce(
        (latest, c) => (c.savedAt > latest ? c.savedAt : latest),
        sheet.createdAt,
      );
      return { sheet, count: own.length, lastAt };
    })
    .sort((a, b) => b.lastAt.localeCompare(a.lastAt) || a.sheet.name.localeCompare(b.sheet.name));
}

export type SheetSort = 'recent' | 'name';

/**
 * Narrows job sheet summaries. Query matches the sheet name, note, or a saved calculation title or calculator type
 * (for example "voltage drop"). `recent` keeps the caller's most-recently-used order; `name` sorts A–Z case-insensitively.
 */
export function filterSheets(
  summaries: readonly SheetSummary[],
  calculations: readonly SavedCalculation[],
  query: string,
  sort: SheetSort = 'recent',
): SheetSummary[] {
  const needle = query.trim().toLocaleLowerCase();
  const matchingByCalculation = new Set<string>();
  if (needle) {
    for (const c of calculations) {
      const text = `${c.title} ${KIND_LABELS[c.calculation.kind]}`.toLocaleLowerCase();
      if (text.includes(needle)) matchingByCalculation.add(c.sheetId);
    }
  }
  const out = summaries.filter((s) => {
    if (!needle) return true;
    return (
      s.sheet.name.toLocaleLowerCase().includes(needle) ||
      s.sheet.note.toLocaleLowerCase().includes(needle) ||
      matchingByCalculation.has(s.sheet.id)
    );
  });
  if (sort === 'name') {
    out.sort(
      (a, b) =>
        a.sheet.name.localeCompare(b.sheet.name, undefined, { sensitivity: 'base' }) ||
        b.lastAt.localeCompare(a.lastAt),
    );
  }
  return out;
}

export const byNewest = (a: SavedCalculation, b: SavedCalculation): number =>
  b.savedAt.localeCompare(a.savedAt) || a.id.localeCompare(b.id);

// ───────────────────────── Text export ─────────────────────────

const dayOf = (iso: string): string => iso.slice(0, 10);

function calcText(saved: SavedCalculation, index: number): string[] {
  const c = saved.calculation;
  const lines = [
    `${index + 1}. ${saved.title} (${KIND_LABELS[c.kind]}, saved ${dayOf(saved.savedAt)})`,
    '   Inputs',
  ];
  for (const i of c.inputs)
    lines.push(`   - ${i.label}: ${i.entered}${i.unit ? ` ${i.unit}` : ''}`);
  lines.push('   Working');
  for (const o of c.outputs)
    lines.push(`   ${o.formula}`, `   ${o.substitution}`, `   ${o.rounding}`);
  if (c.verdict) lines.push(`   ${VERDICT_TEXT[c.verdict]}`);
  lines.push(`   Basis: ${c.basis}`);
  return lines;
}

export const SCOPE_NOTE =
  'Calculated from the values entered. Check the result against the rules that apply to your job.';

/** Plain-text job sheet for the share sheet. */
export function sheetToText(
  sheet: Sheet,
  calcs: readonly SavedCalculation[],
  exportedAt: Date,
): string {
  const own = calcs.filter((c) => c.sheetId === sheet.id).sort(byNewest);
  const head = [`AmpBench job sheet: ${sheet.name}`];
  if (sheet.note) head.push(`Note: ${sheet.note}`);
  head.push(`Exported: ${dayOf(exportedAt.toISOString())}`, '');
  const body =
    own.length === 0
      ? ['No calculations saved yet.']
      : own.flatMap((c, i) => [...calcText(c, i), '']);
  return [...head, ...body, SCOPE_NOTE, ''].join('\n');
}

// ───────────────────────── CSV ─────────────────────────

export const CSV_HEADER = [
  'Sheet',
  'Sheet note',
  'Saved',
  'Title',
  'Type',
  'Inputs',
  'Results',
  'Working',
  'Verdict',
] as const;

function csvRow(sheet: Sheet, saved: SavedCalculation): string[] {
  const c = saved.calculation;
  return [
    sheet.name,
    sheet.note,
    dayOf(saved.savedAt),
    saved.title,
    KIND_LABELS[c.kind],
    c.inputs.map((i) => `${i.label}: ${i.entered}${i.unit ? ` ${i.unit}` : ''}`).join('; '),
    c.outputs.map((o) => `${o.label} = ${o.shown} ${o.unit}`.trim()).join('; '),
    c.outputs.map((o) => `${o.formula}; ${o.substitution}; ${o.rounding}`).join(' | '),
    c.verdict ? VERDICT_TEXT[c.verdict] : '',
  ];
}

export function toCSV(sheets: readonly Sheet[], calcs: readonly SavedCalculation[]): string {
  const sheetById = new Map(sheets.map((s) => [s.id, s]));
  const rows: string[][] = [[...CSV_HEADER]];
  const sorted = [...calcs].sort((a, b) => {
    const sa = sheetById.get(a.sheetId)?.name ?? '';
    const sb = sheetById.get(b.sheetId)?.name ?? '';
    return sa.localeCompare(sb) || a.savedAt.localeCompare(b.savedAt) || a.id.localeCompare(b.id);
  });
  for (const saved of sorted) {
    const sheet = sheetById.get(saved.sheetId);
    if (sheet) rows.push(csvRow(sheet, saved));
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

// ───────────────────────── Backup ─────────────────────────

export const BACKUP_FORMAT = 'ampbench-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_SHEETS = 500;
export const MAX_BACKUP_CALCS = 5_000;

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
  readonly sheets: readonly Sheet[];
  readonly calculations: readonly SavedCalculation[];
}

export function makeBackup(
  sheets: readonly Sheet[],
  calculations: readonly SavedCalculation[],
  now: Date,
): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    sheets,
    calculations,
  };
}

/** Validates the whole file (shapes, bounds, ids and sheet links) before anything is written. */
export function parseBackup(json: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new RangeError('This file is not an AmpBench backup');
  }
  const root = asRecord(raw, 'Backup');
  if (root.format !== BACKUP_FORMAT || typeof root.version !== 'number')
    throw new RangeError('This file is not an AmpBench backup');
  if (root.version > BACKUP_VERSION)
    throw new RangeError('This backup was made by a newer version of AmpBench');
  if (root.version !== BACKUP_VERSION) throw new RangeError('This backup version is not supported');
  if (!Array.isArray(root.sheets) || !Array.isArray(root.calculations))
    throw new RangeError('Backup is incomplete');
  if (root.sheets.length > MAX_BACKUP_SHEETS || root.calculations.length > MAX_BACKUP_CALCS)
    throw new RangeError('Backup is too large');

  const sheets = root.sheets.map((v) => {
    const r = asRecord(v, 'Sheet');
    return makeSheet({
      id: str(r, 'id'),
      name: str(r, 'name'),
      note: str(r, 'note', MAX_NOTE),
      createdAt: str(r, 'createdAt'),
    });
  });
  assertUnique(
    sheets.map((s) => s.id),
    'sheets',
  );
  const calculations = root.calculations.map((v) => {
    const r = asRecord(v, 'Saved calculation');
    return makeSaved({
      id: str(r, 'id'),
      sheetId: str(r, 'sheetId'),
      title: str(r, 'title'),
      savedAt: str(r, 'savedAt'),
      calculation: validateCalculation(r.calculation),
    });
  });
  assertUnique(
    calculations.map((c) => c.id),
    'calculations',
  );
  const sheetIds = new Set(sheets.map((s) => s.id));
  if (calculations.some((c) => !sheetIds.has(c.sheetId)))
    throw new RangeError('Backup has calculations for a missing sheet');
  const exportedAt = typeof root.exportedAt === 'string' ? root.exportedAt : '';
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, sheets, calculations };
}
