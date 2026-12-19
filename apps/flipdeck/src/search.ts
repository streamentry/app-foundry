import type { Card } from './domain.ts';

/** Normalised search text: trimmed, inner whitespace collapsed to one space, toLocaleLowerCase(), NFD-normalised with combining marks (\p{M}) removed, so "ecole" finds "École" and "cafe" finds "café". */
export function searchKey(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLocaleLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}

/** Cards whose front or back contains every whitespace-separated term of the query (any order), in their original order. An empty or blank query returns all cards (a new array). Never mutates the input. */
export function filterCards(cards: readonly Card[], query: string): Card[] {
  const terms = searchKey(query).split(' ').filter((t) => t.length > 0);
  if (terms.length === 0) return [...cards];
  return cards.filter((card) => {
    const front = searchKey(card.front);
    const back = searchKey(card.back);
    return terms.every((term) => front.includes(term) || back.includes(term));
  });
}
