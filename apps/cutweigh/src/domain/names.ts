import { newestFirst } from './order.ts';
import type { LineKind, Test } from './types.ts';

/** Two spellings of one name: case, accents written in two ways, and stray spaces do not count. */
export const nameKey = (name: string): string =>
  name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();

export type Name = { readonly name: string; readonly kind: LineKind };
export type Suggestion = Name & { readonly used: boolean };

/** General words only. The app knows no species and suggests no yields. */
const STARTERS: readonly Name[] = [
  { name: 'Loin', kind: 'cut' },
  { name: 'Shoulder', kind: 'cut' },
  { name: 'Trim', kind: 'byproduct' },
  { name: 'Bone', kind: 'byproduct' },
  { name: 'Fat', kind: 'byproduct' },
  { name: 'Waste', kind: 'waste' },
];
const MOST_SUGGESTIONS = 40;
const keyOf = (n: Name): string => `${n.kind} ${nameKey(n.name)}`;

/**
 * Names to tap, in this order: what this item had last time and is still missing, names from other tests with the
 * most recent first, names already on this ticket (a second tub), and the general words.
 */
export function suggest(tests: readonly Test[], test: Test): Suggestion[] {
  const others = newestFirst(tests.filter((t) => t.id !== test.id));
  const last = others.find((t) => nameKey(t.item) === nameKey(test.item));
  const used = new Set(test.lines.map(keyOf));
  const known: readonly Name[] = [...(last?.lines ?? []), ...others.flatMap((t) => t.lines)];
  const found = new Map<string, Suggestion>();
  for (const { name, kind } of [
    ...known.filter((n) => !used.has(keyOf(n))),
    ...test.lines,
    ...STARTERS,
  ]) {
    if (found.size >= MOST_SUGGESTIONS) break;
    const key = keyOf({ name, kind });
    if (!found.has(key)) found.set(key, { name: name.trim(), kind, used: used.has(key) });
  }
  return [...found.values()];
}
