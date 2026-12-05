import type { IconName } from '@foundry/icons';
import type { FlowType, IdeaSpec } from './types';

const CATEGORY_ICONS: Readonly<Record<string, IconName>> = {
  'Work & field operations': 'work',
  'Small-business admin': 'business',
  'Home & property': 'home',
  'Family & caregiving': 'family',
  'Pets & animals': 'pets',
  'Travel & vehicle': 'travel',
  'Hobbies & crafts': 'crafts',
  'Learning & education': 'learning',
  'Personal admin & money': 'admin',
  'Additional specialist wedges': 'specialist',
};

const FLOW_ICONS: Readonly<Record<FlowType, IconName>> = {
  calculator: 'number',
  handoff: 'people',
  checklist: 'done',
  journal: 'note',
  ledger: 'receipt',
  inventory: 'list',
  timeline: 'calendar',
  register: 'document',
  measure: 'gauge',
  counter: 'chart',
  session: 'timer',
  flashcard: 'card',
  progress: 'chart',
};

/** The symbol for a catalog category name. Unknown categories get the generic mark. */
export function iconForCategory(category: string): IconName {
  return CATEGORY_ICONS[category] ?? 'specialist';
}

/** The symbol that marks a prototype's domain in its header and hero. */
export function categoryIcon(spec: IdeaSpec): IconName {
  return iconForCategory(spec.category);
}

/** The symbol for the records section, chosen by how the prototype is used. */
export function flowIcon(flow: FlowType): IconName {
  return FLOW_ICONS[flow];
}

/** Short heading for the records list. */
export function recordsHeading(flow: FlowType): string {
  return flow === 'timeline' ? 'Dates' : flow === 'counter' ? 'Counters' : flow === 'flashcard' ? 'Cards' : 'Records';
}
