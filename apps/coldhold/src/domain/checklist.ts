import { assertDateKey, type DateKey } from './dates.ts';
import { cleanInitials, cleanText, MAX_NAME } from './text.ts';

export const PHASES = ['opening', 'closing'] as const;
export type Phase = (typeof PHASES)[number];

export const PHASE_LABELS: Readonly<Record<Phase, string>> = { opening: 'Opening', closing: 'Closing' };

export const MAX_ITEMS = 60;

/** A task the owner defined, such as "Walk-through of all units". */
export interface ChecklistItem {
  readonly id: string;
  readonly name: string;
  readonly phase: Phase;
}

/** One tick of one task on one local date. A new date starts every task unticked again. */
export interface ChecklistTick {
  readonly id: string;
  readonly itemId: string;
  readonly date: DateKey;
  readonly doneAt: number;
  readonly initials: string;
}

export function makeItem(input: ChecklistItem): ChecklistItem {
  if (!PHASES.includes(input.phase)) throw new RangeError('Checklist phase must be opening or closing');
  return { id: cleanText(input.id, 80, 'Task id', true), name: cleanText(input.name, MAX_NAME, 'Task name', true), phase: input.phase };
}

export function makeTick(input: ChecklistTick): ChecklistTick {
  if (!Number.isInteger(input.doneAt) || input.doneAt <= 0) throw new RangeError('The tick time is not valid');
  return {
    id: cleanText(input.id, 80, 'Tick id', true),
    itemId: cleanText(input.itemId, 80, 'Task id', true),
    date: assertDateKey(input.date),
    doneAt: input.doneAt,
    initials: cleanInitials(input.initials),
  };
}

/** Editable generic starting headings. They are not a required or complete list. */
export const STARTER_TASKS: readonly { readonly name: string; readonly phase: Phase }[] = [
  { name: 'Walk through every unit', phase: 'opening' },
  { name: 'Thermometer cleaned and working', phase: 'opening' },
  { name: 'Hand-wash stations stocked', phase: 'opening' },
  { name: 'Units closed and latched', phase: 'closing' },
  { name: 'Food covered and labelled', phase: 'closing' },
  { name: 'Surfaces cleaned', phase: 'closing' },
];

export interface TaskRow { readonly item: ChecklistItem; readonly tick: ChecklistTick | null }
export interface PhaseSection { readonly phase: Phase; readonly rows: readonly TaskRow[]; readonly done: number }

/** The checklist for one local date: every task with its tick for that date, grouped by phase. */
export function dayChecklist(items: readonly ChecklistItem[], ticks: readonly ChecklistTick[], date: DateKey): PhaseSection[] {
  const byItem = new Map<string, ChecklistTick>();
  for (const t of ticks) if (t.date === date) byItem.set(t.itemId, t);
  return PHASES.map((phase) => {
    const rows = items.filter((i) => i.phase === phase).map((item): TaskRow => ({ item, tick: byItem.get(item.id) ?? null }));
    return { phase, rows, done: rows.filter((r) => r.tick !== null).length };
  });
}

export function progressText(section: Pick<PhaseSection, 'rows' | 'done'>): string {
  return `${section.done} of ${section.rows.length} done`;
}
