import { LIMITS, isAct, type Act, type House, type Item } from './types.ts';

/** The same list comes back when nothing moves, so that nothing is saved for it. */
export function moveTo(items: readonly Item[], from: number, to: number): readonly Item[] {
  const item = items[from];
  if (!item || from === to || to < 0 || to >= items.length) return items;
  const rest = items.filter((_, i) => i !== from);
  return [...rest.slice(0, to), item, ...rest.slice(to)];
}

export function moveItem(items: readonly Item[], id: string, by: 1 | -1): readonly Item[] {
  const from = items.findIndex((i) => i.id === id);
  return from < 0 ? items : moveTo(items, from, from + by);
}

/** Replaces the item with this id, or adds it after another one or at the end. Null when the programme is full. */
export function putItem(
  items: readonly Item[],
  item: Item,
  after: string | null = null,
): readonly Item[] | null {
  if (items.some((i) => i.id === item.id)) return items.map((i) => (i.id === item.id ? item : i));
  if (items.length >= LIMITS.items) return null;
  const at = items.findIndex((i) => i.id === after);
  return at < 0 ? [...items, item] : [...items.slice(0, at + 1), item, ...items.slice(at + 1)];
}

export const dropItem = (items: readonly Item[], id: string): readonly Item[] =>
  items.filter((i) => i.id !== id);

/** What is typed is kept as typed, without what cannot be seen. */
export const tidy = (text: string): string =>
  text
    .normalize('NFC')
    .replace(/[\s\p{Cc}]+/gu, ' ')
    .trim();

/** Two spellings of one person, as far as capitals and spaces go. */
export const personKey = (name: string): string => tidy(name).toLocaleLowerCase();

/** "Ada, Ben & Cleo" is three people. Nobody is on stage twice. */
export function splitNames(text: string): readonly string[] {
  const names = text
    .split(/[,;\n&]/)
    .map(tidy)
    .filter((n) => n !== '');
  return names.filter((n, i) => names.findIndex((m) => personKey(m) === personKey(n)) === i);
}

/**
 * A new act stands on the stage of the last one, because programmes are typed in groups. Its length is not known until
 * somebody says it: an end time must not look certain because of a number that nobody entered.
 */
export function blankAct(id: string, items: readonly Item[], house: House): Act {
  const last = items.filter(isAct).at(-1);
  return {
    kind: 'act',
    id,
    performers: [],
    accompanist: '',
    piece: '',
    composer: '',
    seconds: null,
    setupId: last?.setupId ?? house.setups[0]?.id ?? 'piano',
    needs: [],
    level: null,
    change: null,
    pinned: false,
  };
}
