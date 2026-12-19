import type { Deck } from './domain.ts';

/** Comparison key for a card front: trimmed, inner whitespace collapsed to one space, lower-cased with toLocaleLowerCase(), Unicode NFC-normalised. */
export function frontKey(front: string): string {
  return front.trim().replace(/\s+/g, ' ').toLocaleLowerCase().normalize('NFC');
}

/** Splits pasted pairs into those to add and a count of duplicates: a pair is a duplicate when its front matches a card already in the deck, or an earlier pair in the same paste (first one wins). Order of kept pairs is preserved. */
export function dropExisting(
  pairs: readonly (readonly [string, string])[],
  deck: Deck | undefined,
): { pairs: [string, string][]; duplicates: number } {
  const seen = new Set((deck?.cards ?? []).map((c) => frontKey(c.front)));
  const kept: [string, string][] = [];
  let duplicates = 0;
  for (const [front, back] of pairs) {
    const key = frontKey(front);
    if (seen.has(key)) { duplicates += 1; continue; }
    seen.add(key);
    kept.push([front, back]);
  }
  return { pairs: kept, duplicates };
}
