/** Checklist templates: ordered sections of items that the user owns and edits. */
import { cleanText, newId } from './text.ts';
import {
  MAX_ITEM_TEXT, MAX_ITEMS_PER_SECTION, MAX_ITEMS_TOTAL, MAX_NAME, MAX_SECTIONS,
  type ChecklistItem, type ChecklistSection, type Template,
} from './types.ts';

export interface FlatItem {
  readonly key: string;
  readonly sectionId: string;
  readonly sectionTitle: string;
  readonly text: string;
}

export function makeItem(input: ChecklistItem): ChecklistItem {
  return { id: cleanText(input.id, 80, 'Item id', true), text: cleanText(input.text, MAX_ITEM_TEXT, 'Item text', true) };
}

/** Validates sections as a whole: bounds, non-empty text and ids that are unique across the checklist. */
export function makeSections(input: readonly ChecklistSection[]): ChecklistSection[] {
  if (input.length < 1) throw new RangeError('A checklist needs at least one section');
  if (input.length > MAX_SECTIONS) throw new RangeError(`A checklist can have at most ${MAX_SECTIONS} sections`);
  const ids = new Set<string>();
  let total = 0;
  const sections = input.map((s) => {
    const id = cleanText(s.id, 80, 'Section id', true);
    if (s.items.length < 1) throw new RangeError('Each section needs at least one item');
    if (s.items.length > MAX_ITEMS_PER_SECTION) throw new RangeError(`A section can have at most ${MAX_ITEMS_PER_SECTION} items`);
    const items = s.items.map(makeItem);
    total += items.length;
    for (const key of [id, ...items.map((i) => i.id)]) {
      if (ids.has(key)) throw new RangeError('Checklist ids must be unique');
      ids.add(key);
    }
    return { id, title: cleanText(s.title, MAX_NAME, 'Section title', true), items };
  });
  if (total > MAX_ITEMS_TOTAL) throw new RangeError(`A checklist can have at most ${MAX_ITEMS_TOTAL} items`);
  return sections;
}

export function makeTemplate(input: Template): Template {
  return {
    id: cleanText(input.id, 80, 'Checklist id', true),
    name: cleanText(input.name, MAX_NAME, 'Checklist name', true),
    sections: makeSections(input.sections),
  };
}

export function flattenItems(sections: readonly ChecklistSection[]): FlatItem[] {
  return sections.flatMap((s) => s.items.map((i) => ({ key: i.id, sectionId: s.id, sectionTitle: s.title, text: i.text })));
}

export function countItems(sections: readonly ChecklistSection[]): number {
  return sections.reduce((n, s) => n + s.items.length, 0);
}

/** Moves the element at `index` by `delta` positions; returns the same order when it cannot move. */
export function moveAt<T>(list: readonly T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) return [...list];
  const next = [...list];
  const [picked] = next.splice(index, 1);
  next.splice(target, 0, picked as T);
  return next;
}

const replaceAt = <T>(list: readonly T[], index: number, value: T): T[] => list.map((v, i) => (i === index ? value : v));
const removeAt = <T>(list: readonly T[], index: number): T[] => list.filter((_, i) => i !== index);

export function addSection(sections: readonly ChecklistSection[], title: string, id = newId('sec'), itemId = newId('it')): ChecklistSection[] {
  return [...sections, { id, title, items: [{ id: itemId, text: '' }] }];
}

export function removeSection(sections: readonly ChecklistSection[], index: number): ChecklistSection[] {
  return removeAt(sections, index);
}

export function renameSection(sections: readonly ChecklistSection[], index: number, title: string): ChecklistSection[] {
  const s = sections[index];
  return s ? replaceAt(sections, index, { ...s, title }) : [...sections];
}

export function addItem(sections: readonly ChecklistSection[], sectionIndex: number, id = newId('it')): ChecklistSection[] {
  const s = sections[sectionIndex];
  return s ? replaceAt(sections, sectionIndex, { ...s, items: [...s.items, { id, text: '' }] }) : [...sections];
}

export function setItemText(sections: readonly ChecklistSection[], sectionIndex: number, itemIndex: number, text: string): ChecklistSection[] {
  const s = sections[sectionIndex];
  const item = s?.items[itemIndex];
  if (!s || !item) return [...sections];
  return replaceAt(sections, sectionIndex, { ...s, items: replaceAt(s.items, itemIndex, { ...item, text }) });
}

export function removeItem(sections: readonly ChecklistSection[], sectionIndex: number, itemIndex: number): ChecklistSection[] {
  const s = sections[sectionIndex];
  return s ? replaceAt(sections, sectionIndex, { ...s, items: removeAt(s.items, itemIndex) }) : [...sections];
}

export function moveItem(sections: readonly ChecklistSection[], sectionIndex: number, itemIndex: number, delta: number): ChecklistSection[] {
  const s = sections[sectionIndex];
  return s ? replaceAt(sections, sectionIndex, { ...s, items: moveAt(s.items, itemIndex, delta) }) : [...sections];
}

/** A copy with fresh ids, so the copy and the original never share item keys. */
export function duplicateTemplate(source: Template, id = newId('tpl'), name = `${source.name} copy`): Template {
  let n = 0;
  const fresh = (prefix: string) => `${prefix}_${id}_${(n++).toString(36)}`;
  return makeTemplate({
    id,
    name: name.slice(0, MAX_NAME),
    sections: source.sections.map((s) => ({ id: fresh('sec'), title: s.title, items: s.items.map((i) => ({ id: fresh('it'), text: i.text })) })),
  });
}

const section = (id: string, title: string, items: readonly string[]): ChecklistSection => ({
  id: `starter-${id}`,
  title,
  items: items.map((text, i) => ({ id: `starter-${id}-${i + 1}`, text })),
});

/** Generic, editable starting headings. They cite no code or standard and carry no pass criteria. */
export const STARTER_TEMPLATE: Template = {
  id: 'starter-general',
  name: 'General building walk',
  sections: [
    section('ext', 'Extinguishers', [
      'Extinguishers are present where expected',
      'Gauges read in the normal range',
      'Tags or labels are readable and dated',
      'Access to each extinguisher is clear',
    ]),
    section('exit', 'Exit signs and lighting', [
      'Exit signs are lit',
      'Signs can be seen from the path of travel',
      'No sign is blocked or damaged',
    ]),
    section('emer', 'Emergency lighting', [
      'Lights come on during a test',
      'Lamps and housings are undamaged',
      'Test date is recorded',
    ]),
    section('alarm', 'Alarm panel', [
      'Panel shows its normal status',
      'No trouble or supervisory messages are showing',
      'Horns, strobes and pull stations are in place',
      'Panel is reachable and its zone list is posted',
    ]),
    section('spk', 'Sprinkler and standpipe', [
      'Main valve is open and secured',
      'Gauges show a normal pressure',
      'Sprinkler heads are clean and undamaged',
      'Fire department connection is visible and capped',
    ]),
    section('door', 'Fire doors', [
      'Doors close and latch on their own',
      'Door hardware is undamaged',
      'No door is wedged open',
    ]),
    section('egress', 'Egress paths', [
      'Corridors and stairs are clear',
      'Exit doors open without a key',
      'Exit discharge outside is clear',
    ]),
    section('hood', 'Kitchen hood', [
      'Hood and filters are clean',
      'No grease build-up is visible on ducts',
      'Suppression nozzles are in place',
    ]),
    section('house', 'Housekeeping', [
      'Combustibles are stored away from heat sources',
      'Electrical panels have clear space in front',
      'Rubbish is not stacked near ignition sources',
    ]),
  ],
};
