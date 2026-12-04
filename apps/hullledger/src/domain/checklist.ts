/**
 * The launch-prep list belongs to the owner. The starter lines are generic prompts the owner can
 * edit or delete; they are not a safety, inspection or legal checklist.
 */
import type { DateKey } from './dates.ts';
import type { ChecklistItem } from './vessel.ts';
import { makeCheckItem, MAX_CHECK_ITEMS } from './vessel.ts';

export const STARTER_LINES: readonly string[] = [
  'Drain plug in and hull checked for damage',
  'Batteries charged, terminals cleaned',
  'Bilge pump and float switch run',
  'Fuel lines, clamps and vents looked over',
  'Cooling water flows on first start',
  'Navigation lights and horn work',
  'Lines, fenders and anchor aboard',
  'Equipment dates reviewed in HullLedger',
  'Trailer lights, tyres and bearings (if trailered)',
];

export function sortChecklist(items: readonly ChecklistItem[]): ChecklistItem[] {
  return [...items].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}

export function nextPosition(items: readonly ChecklistItem[]): number {
  return items.reduce((max, i) => Math.max(max, i.position + 1), 0);
}

export function canAddCheckItems(existing: number, adding: number): boolean {
  return existing + adding <= MAX_CHECK_ITEMS;
}

export function starterItems(vesselId: string, existing: readonly ChecklistItem[], makeId: () => string): ChecklistItem[] {
  if (!canAddCheckItems(existing.length, STARTER_LINES.length)) throw new RangeError('This list is full');
  const start = nextPosition(existing);
  return STARTER_LINES.map((text, i) => makeCheckItem({ id: makeId(), vesselId, text, position: start + i, doneOn: null }));
}

export function toggled(item: ChecklistItem, today: DateKey): ChecklistItem {
  return { ...item, doneOn: item.doneOn ? null : today };
}

/** Move an item one place up (-1) or down (1). Returns only the items whose position changed. */
export function moved(items: readonly ChecklistItem[], id: string, direction: -1 | 1): ChecklistItem[] {
  const sorted = sortChecklist(items);
  const index = sorted.findIndex((i) => i.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= sorted.length) return [];
  const order = sorted.map((i) => i.id);
  [order[index], order[target]] = [order[target] ?? '', order[index] ?? ''];
  const byId = new Map(sorted.map((i) => [i.id, i]));
  return order
    .map((itemId, position) => ({ item: byId.get(itemId), position }))
    .filter((x): x is { item: ChecklistItem; position: number } => x.item !== undefined && x.item.position !== x.position)
    .map(({ item, position }) => ({ ...item, position }));
}
