/** Inspections, systems, grading, status and document numbers. Pure and immutable. */
import { newId } from './dates.ts';
import { estimateTotals, type EstimateTotals } from './lines.ts';
import {
  PRICEABLE,
  type EstimateLine,
  type Glyph,
  type Grade,
  type Inspection,
  type InspectionStatus,
  type Item,
  type Settings,
  type Tombstone,
} from './types.ts';
import { makeInspection, makeItem, makeTombstone, MAX_NUMBER } from './validate.ts';

/** Editable generic headings. The owner can rename, remove or add any of them; they are not a standard. */
export const STARTER_SYSTEMS: ReadonlyArray<{ readonly name: string; readonly glyph: Glyph }> = [
  { name: 'Brakes', glyph: 'brakes' },
  { name: 'Tires', glyph: 'tires' },
  { name: 'Suspension', glyph: 'suspension' },
  { name: 'Steering', glyph: 'steering' },
  { name: 'Fluids', glyph: 'fluids' },
  { name: 'Battery and charging', glyph: 'battery' },
  { name: 'Lights', glyph: 'lights' },
  { name: 'Belts and hoses', glyph: 'belts' },
  { name: 'Exhaust', glyph: 'exhaust' },
  { name: 'Body and glass', glyph: 'body' },
];

/** "LS-0007". */
export function formatNumber(n: number): string {
  return `LS-${String(n).padStart(4, '0')}`;
}

export type InspectionFields = Omit<
  Inspection,
  'id' | 'number' | 'status' | 'createdOn' | 'currency' | 'odometerUnit'
>;

export interface NewInspectionResult {
  readonly nextNumber: number;
  readonly inspection: Inspection;
  readonly items: readonly Item[];
}

/**
 * Takes the next document number and builds the inspection with its starter systems. The caller stores the returned
 * counter in the same transaction as the inspection. The counter only goes up.
 */
export function createInspection(
  nextNumber: number,
  fields: InspectionFields,
  settings: Settings,
  today: string,
  id = newId('ins'),
): NewInspectionResult {
  if (!Number.isSafeInteger(nextNumber) || nextNumber < 1 || nextNumber > MAX_NUMBER)
    throw new RangeError('No more document numbers are available');
  const inspection = makeInspection({
    ...fields,
    id,
    number: nextNumber,
    status: 'open',
    createdOn: today,
    currency: settings.currency,
    odometerUnit: settings.odometerUnit,
  });
  const items = STARTER_SYSTEMS.map((s, position) =>
    makeItem({
      id: `${id}_s${position}`,
      inspectionId: id,
      position,
      name: s.name,
      glyph: s.glyph,
      grade: 'ungraded',
      note: '',
    }),
  );
  return { nextNumber: nextNumber + 1, inspection, items };
}

/**
 * Applies edited vehicle fields. Number, status, currency and unit stay as they were. The tax rate cannot change while
 * any line has a customer decision, because the decision record covers the amount the customer saw.
 */
export function updateVehicle(
  previous: Inspection,
  fields: InspectionFields,
  lines: readonly EstimateLine[] = [],
): Inspection {
  const next = makeInspection({ ...previous, ...fields });
  if (next.taxBps !== previous.taxBps && lines.some((l) => l.decision !== 'pending')) {
    throw new RangeError('Reopen decided lines before changing the tax rate');
  }
  return next;
}

/** Adds a system at the end of the rail. */
export function addItem(
  inspectionId: string,
  existing: readonly Item[],
  name: string,
  id = newId('itm'),
): Item {
  const position = existing.reduce((max, i) => Math.max(max, i.position + 1), 0);
  return makeItem({
    id,
    inspectionId,
    position,
    name,
    glyph: 'generic',
    grade: 'ungraded',
    note: '',
  });
}

/**
 * Sets the grade. The app never grades anything itself. An item that carries estimate lines must stay WATCH or FIX,
 * so clearing it is refused until its lines are removed.
 */
export function setGrade(item: Item, grade: Grade, itemLines: readonly EstimateLine[]): Item {
  if (!PRICEABLE.includes(grade) && itemLines.length > 0) {
    throw new RangeError(
      'Remove this system’s estimate lines before grading it OK or clearing the grade',
    );
  }
  return makeItem({ ...item, grade });
}

export function closeInspection(inspection: Inspection): Inspection {
  if (inspection.status !== 'open') throw new RangeError('This inspection is already done');
  return makeInspection({ ...inspection, status: 'done' });
}

export function reopenInspection(inspection: Inspection): Inspection {
  if (inspection.status !== 'done') throw new RangeError('This inspection is already open');
  return makeInspection({ ...inspection, status: 'open' });
}

/** The skipped number that remains after an inspection is deleted. The number is never issued again. */
export function deleteInspection(inspection: Inspection, today: string): Tombstone {
  return makeTombstone({ number: inspection.number, deletedOn: today });
}

/** Whole-collection number rules: unique, below the counter, and never both live and deleted. */
export function assertNumberIntegrity(
  nextNumber: number,
  inspections: readonly Inspection[],
  tombstones: readonly Tombstone[],
): void {
  const live = inspections.map((i) => i.number);
  const dead = tombstones.map((t) => t.number);
  if (new Set(live).size !== live.length) throw new RangeError('Two inspections share a number');
  if (new Set(dead).size !== dead.length) throw new RangeError('A deleted number is listed twice');
  if (dead.some((n) => live.includes(n))) throw new RangeError('A deleted number is also in use');
  if ([...live, ...dead].some((n) => n >= nextNumber))
    throw new RangeError('The number counter would reuse a number');
}

/** Numbers that were never kept: below the counter, neither live nor deleted. Shown so a gap is never a surprise. */
export function unaccountedNumbers(
  nextNumber: number,
  inspections: readonly Inspection[],
  tombstones: readonly Tombstone[],
): number[] {
  const known = new Set([...inspections.map((i) => i.number), ...tombstones.map((t) => t.number)]);
  return Array.from({ length: Math.max(0, nextNumber - 1) }, (_, i) => i + 1).filter(
    (n) => !known.has(n),
  );
}

export function vehicleLabel(i: Inspection): string {
  const label = [i.year === null ? '' : String(i.year), i.make, i.model].filter(Boolean).join(' ');
  return label || i.plate || i.vin || 'Vehicle';
}

/** Plate, or the last six characters of the VIN, for a quick identifier. */
export function vehicleTag(i: Inspection): string {
  if (i.plate) return i.plate;
  return i.vin ? `VIN …${i.vin.slice(-6)}` : '';
}

export interface Summary {
  readonly inspection: Inspection;
  readonly counts: Readonly<Record<Grade, number>>;
  readonly awaiting: number;
  readonly totals: EstimateTotals;
}

export function summarize(
  inspection: Inspection,
  items: readonly Item[],
  lines: readonly EstimateLine[],
): Summary {
  const counts: Record<Grade, number> = { ungraded: 0, ok: 0, watch: 0, fix: 0 };
  for (const item of items) counts[item.grade] += 1;
  return {
    inspection,
    counts,
    awaiting: lines.filter((l) => l.decision === 'pending').length,
    totals: estimateTotals(lines, inspection.taxBps),
  };
}

/** Open inspections first, then the newest number first. */
export function sortSummaries(list: readonly Summary[]): Summary[] {
  const rank = (s: InspectionStatus) => (s === 'open' ? 0 : 1);
  return [...list].sort(
    (a, b) =>
      rank(a.inspection.status) - rank(b.inspection.status) ||
      b.inspection.number - a.inspection.number,
  );
}

export type SummaryFilter = 'all' | 'open' | 'awaiting';

/**
 * Narrows the home list. Search matches number, vehicle label, plate, VIN, customer or phone digits; the filter
 * keeps only open inspections or those with lines awaiting a customer decision. Results keep the list's order.
 */
export function filterSummaries(
  list: readonly Summary[],
  query: string,
  filter: SummaryFilter = 'all',
): Summary[] {
  const needle = query.trim().toLocaleLowerCase();
  const digits = needle.replace(/\D/g, '');
  return list.filter((s) => {
    if (filter === 'open' && s.inspection.status !== 'open') return false;
    if (filter === 'awaiting' && s.awaiting === 0) return false;
    if (!needle) return true;
    const i = s.inspection;
    const fields = [
      formatNumber(i.number),
      vehicleLabel(i),
      vehicleTag(i),
      i.plate,
      i.vin,
      i.customerName,
      i.phone,
    ];
    if (fields.some((field) => field.toLocaleLowerCase().includes(needle))) return true;
    return digits.length >= 3 && i.phone.replace(/\D/g, '').includes(digits);
  });
}

/** "LS-0001", "LS-0003 to LS-0007": consecutive numbers collapse into one range so a long gap stays one short line. */
export function formatNumberRanges(numbers: readonly number[]): string {
  const sorted = [...numbers].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const start = sorted[i] ?? 0;
    let end = start;
    while (sorted[i + 1] === end + 1) {
      end += 1;
      i += 1;
    }
    parts.push(
      end === start ? formatNumber(start) : `${formatNumber(start)} to ${formatNumber(end)}`,
    );
  }
  return parts.join(', ');
}
