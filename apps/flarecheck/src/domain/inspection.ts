/** Inspections, per-item results, deficiencies and the rules that connect them. */
import { assertDateKey, type DateKey } from './dates.ts';
import { flattenItems, makeSections, type FlatItem } from './checklist.ts';
import { cleanText, normalizeText } from './text.ts';
import {
  INSPECTION_STATUSES,
  MAX_NAME,
  MAX_NOTE,
  RESULTS,
  SEVERITIES,
  SEVERITY_RANK,
  type Deficiency,
  type Inspection,
  type ItemResult,
  type ResultValue,
  type Severity,
} from './types.ts';

export function makeInspection(input: Inspection): Inspection {
  if (!INSPECTION_STATUSES.includes(input.status))
    throw new RangeError('Inspection status is not valid');
  const finishedOn = input.finishedOn === null ? null : assertDateKey(input.finishedOn);
  if (input.status === 'finished' && finishedOn === null)
    throw new RangeError('A finished inspection needs a finish date');
  if (input.status === 'draft' && finishedOn !== null)
    throw new RangeError('A draft inspection has no finish date');
  return {
    id: cleanText(input.id, 80, 'Inspection id', true),
    siteId: cleanText(input.siteId, 80, 'Site', true),
    templateName: cleanText(input.templateName, MAX_NAME, 'Checklist name', true),
    sections: makeSections(input.sections),
    date: assertDateKey(input.date),
    inspector: cleanText(input.inspector, MAX_NAME, 'Inspector name'),
    status: input.status,
    finishedOn,
  };
}

export function makeResult(input: ItemResult): ItemResult {
  if (!RESULTS.includes(input.result)) throw new RangeError('Result is not valid');
  const itemKey = cleanText(input.itemKey, 80, 'Item', true);
  const inspectionId = cleanText(input.inspectionId, 80, 'Inspection', true);
  if (input.result !== 'deficient') {
    if (input.severity !== null || input.note.trim() !== '')
      throw new RangeError('Only a deficient item has a severity or a note');
    return { inspectionId, itemKey, result: input.result, severity: null, note: '' };
  }
  if (input.severity === null || !SEVERITIES.includes(input.severity))
    throw new RangeError('A deficient item needs a severity');
  return {
    inspectionId,
    itemKey,
    result: 'deficient',
    severity: input.severity,
    note: cleanText(input.note, MAX_NOTE, 'Note'),
  };
}

/** The result after the inspector taps a result button. A new Deficient starts as Minor and keeps any earlier note. */
export function answerItem(
  inspectionId: string,
  itemKey: string,
  value: ResultValue,
  previous?: ItemResult,
): ItemResult {
  if (value !== 'deficient')
    return makeResult({ inspectionId, itemKey, result: value, severity: null, note: '' });
  return makeResult({
    inspectionId,
    itemKey,
    result: 'deficient',
    severity: previous?.severity ?? 'minor',
    note: previous?.note ?? '',
  });
}

export function resultMap(results: readonly ItemResult[]): ReadonlyMap<string, ItemResult> {
  return new Map(results.map((r) => [r.itemKey, r]));
}

export interface Progress {
  readonly total: number;
  readonly answered: number;
  readonly pass: number;
  readonly deficient: number;
  readonly na: number;
  readonly notChecked: number;
  readonly bySeverity: Readonly<Record<Severity, number>>;
}

/** Counts only results that belong to an item in the inspection's checklist snapshot. */
export function progress(
  inspection: Pick<Inspection, 'sections'>,
  results: readonly ItemResult[],
): Progress {
  const items = flattenItems(inspection.sections);
  const byKey = resultMap(results);
  const counts = { pass: 0, deficient: 0, na: 0 };
  const bySeverity: Record<Severity, number> = { minor: 0, major: 0, critical: 0 };
  for (const item of items) {
    const r = byKey.get(item.key);
    if (!r) continue;
    counts[r.result] += 1;
    if (r.severity) bySeverity[r.severity] += 1;
  }
  const answered = counts.pass + counts.deficient + counts.na;
  return {
    total: items.length,
    answered,
    ...counts,
    notChecked: items.length - answered,
    bySeverity,
  };
}

export function describeProgress(p: Pick<Progress, 'answered' | 'total'>): string {
  return `${p.answered} of ${p.total} answered`;
}

/** Index of the next unanswered item after `afterKey` (wrapping to the start), or null when all are answered. */
export function nextUnansweredIndex(
  items: readonly FlatItem[],
  results: readonly ItemResult[],
  afterKey: string | null,
): number | null {
  const answered = resultMap(results);
  const start = afterKey === null ? 0 : items.findIndex((i) => i.key === afterKey) + 1;
  for (let step = 0; step < items.length; step += 1) {
    const index = (start + step) % items.length;
    const item = items[index];
    if (item && !answered.has(item.key)) return index;
  }
  return null;
}

export interface Finished {
  readonly inspection: Inspection;
  readonly deficiencies: readonly Deficiency[];
}

export const deficiencyId = (inspectionId: string, itemKey: string): string =>
  `${inspectionId}:${itemKey}`;

/** Marks a draft finished and derives one deficiency per deficient result. Unanswered items stay "Not checked". */
export function finishInspection(
  inspection: Inspection,
  results: readonly ItemResult[],
  today: DateKey,
): Finished {
  if (inspection.status !== 'draft') throw new RangeError('This inspection is already finished');
  const finished = makeInspection({ ...inspection, status: 'finished', finishedOn: today });
  const byKey = resultMap(results);
  const deficiencies: Deficiency[] = [];
  for (const item of flattenItems(inspection.sections)) {
    const r = byKey.get(item.key);
    if (!r || r.result !== 'deficient') continue;
    const checked = makeResult(r);
    deficiencies.push({
      id: deficiencyId(inspection.id, item.key),
      siteId: inspection.siteId,
      inspectionId: inspection.id,
      itemKey: item.key,
      sectionTitle: item.sectionTitle,
      itemText: item.text,
      severity: checked.severity as Severity,
      note: checked.note,
      foundOn: inspection.date,
      correctedOn: null,
      correctionNote: '',
    });
  }
  return { inspection: finished, deficiencies };
}

/** A finished inspection is read-only. Call before any write to its results. */
export function assertEditable(inspection: Pick<Inspection, 'status'>): void {
  if (inspection.status !== 'draft')
    throw new RangeError('A finished inspection cannot be changed');
}

export const isOpen = (d: Pick<Deficiency, 'correctedOn'>): boolean => d.correctedOn === null;

export function correctDeficiency(
  d: Deficiency,
  correctedOn: DateKey,
  note: string,
  today: DateKey,
): Deficiency {
  const day = assertDateKey(correctedOn);
  if (day < d.foundOn)
    throw new RangeError('The correction date cannot be before the date the deficiency was found');
  if (day > today) throw new RangeError('The correction date cannot be in the future');
  return { ...d, correctedOn: day, correctionNote: cleanText(note, MAX_NOTE, 'Correction note') };
}

export function reopenDeficiency(d: Deficiency): Deficiency {
  return { ...d, correctedOn: null, correctionNote: '' };
}

/** Critical first, then major, then minor; oldest finding first within a severity. */
export function sortDeficiencies(list: readonly Deficiency[]): Deficiency[] {
  return [...list].sort(
    (a, b) =>
      SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
      a.foundOn.localeCompare(b.foundOn) ||
      a.id.localeCompare(b.id),
  );
}

export type SeverityFilter = 'all' | Severity;
export type DeficiencyCounts = Readonly<Record<SeverityFilter, number>>;

/** Counts of a deficiency list by severity, plus the unfiltered total. */
export function countDeficiencies(list: readonly Deficiency[]): DeficiencyCounts {
  const counts: Record<SeverityFilter, number> = {
    all: list.length,
    critical: 0,
    major: 0,
    minor: 0,
  };
  for (const d of list) counts[d.severity] += 1;
  return counts;
}

/** Narrows deficiencies to one severity, preserving the input order. */
export function filterDeficiencies(
  list: readonly Deficiency[],
  filter: SeverityFilter,
): Deficiency[] {
  if (filter === 'all') return [...list];
  return list.filter((d) => d.severity === filter);
}

/** The open deficiency at this site for the same checklist item, matched by item key or by item text. */
export function carriedForward(
  open: readonly Deficiency[],
  siteId: string,
  item: Pick<FlatItem, 'key' | 'text'>,
): Deficiency | null {
  const text = normalizeText(item.text);
  return (
    open.find(
      (d) =>
        d.siteId === siteId &&
        d.correctedOn === null &&
        (d.itemKey === item.key || normalizeText(d.itemText) === text),
    ) ?? null
  );
}

export function describeDeficiencyAge(d: Pick<Deficiency, 'foundOn' | 'correctedOn'>): string {
  return d.correctedOn
    ? `Found ${d.foundOn}, corrected ${d.correctedOn}`
    : `Found ${d.foundOn}, still open`;
}
