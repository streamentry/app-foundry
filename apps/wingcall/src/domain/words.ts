import { isAct, type BreakKind, type House, type Item, type Need } from './types.ts';

/** Names that appear on screens and on paper alike. */
export const NEED_NAMES: Readonly<Record<Need, string>> = {
  stand: 'Music stand',
  footstool: 'Footstool',
  turner: 'Page turner',
  chairs: 'Chairs',
  microphone: 'Microphone',
};
export const BREAK_NAMES: Readonly<Record<BreakKind, string>> = {
  welcome: 'Welcome',
  interval: 'Interval',
  awards: 'Awards',
  photo: 'Group photo',
};

export const setupName = (house: House, id: string): string =>
  house.setups.find((s) => s.id === id)?.name ?? 'Unknown setup';

/** "Ada", "Ada and Ben", "Ada, Ben and Cleo" */
export const listNames = (names: readonly string[]): string =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

/** Who or what an item is, in one line. */
export function itemName(item: Item): string {
  if (!isAct(item)) return item.title || BREAK_NAMES[item.kind];
  return listNames(item.performers) || item.piece || 'Unnamed act';
}

/** "Sonatina (Clementi)", or whichever of the two there is. */
export const pieceLine = (piece: string, composer: string): string =>
  piece && composer ? `${piece} (${composer})` : piece || composer;
