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
export const lineKey = (n: Name): string => `${n.kind} ${nameKey(n.name)}`;

/**
 * Names to tap, in this order: what this item had last time and is still missing, names from other tests with the
 * most recent first, names already on this ticket (a second tub), and the general words.
 */
export function suggest(tests: readonly Test[], test: Test): Suggestion[] {
  const others = newestFirst(tests.filter((t) => t.id !== test.id));
  const last = others.find((t) => nameKey(t.item) === nameKey(test.item));
  const used = new Set(test.lines.map(lineKey));
  const known: readonly Name[] = [...(last?.lines ?? []), ...others.flatMap((t) => t.lines)];
  const found = new Map<string, Suggestion>();
  for (const { name, kind } of [
    ...known.filter((n) => !used.has(lineKey(n))),
    ...test.lines,
    ...STARTERS,
  ]) {
    if (found.size >= MOST_SUGGESTIONS) break;
    const key = lineKey({ name, kind });
    if (!found.has(key)) found.set(key, { name: name.trim(), kind, used: used.has(key) });
  }
  return [...found.values()];
}

const MOST_KNOWN = 6;

/** Names used before that go with what is typed so far, or that it goes on from: "lamb", "Lamb shoulders". */
function known(names: readonly string[], typed: string): string[] {
  const key = nameKey(typed);
  const found = new Map<string, string>();
  for (const name of names) {
    const own = nameKey(name);
    if (own !== '' && !found.has(own)) found.set(own, name.trim());
  }
  if (found.has(key)) return [];
  return [...found]
    .filter(([own]) => own.includes(key) || key.includes(own))
    .slice(0, MOST_KNOWN)
    .map(([, name]) => name);
}

/** Items of earlier tests, the newest first. Choosing one keeps its tests in one history. */
export const knownItems = (tests: readonly Test[], typed: string): string[] =>
  known(
    newestFirst(tests).map((t) => t.item),
    typed,
  );
export const knownSuppliers = (tests: readonly Test[], typed: string): string[] =>
  known(
    newestFirst(tests).map((t) => t.supplier),
    typed,
  );
