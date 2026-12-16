import { CATEGORY_LABEL, type Category, type Expense } from './domain.ts';

/** A repeatable expense: what was bought, in which category, and how much. */
export interface Pick { category: Category; note: string; minor: number }

/**
 * Distinct (category, note, amount) combinations, newest first: later day first, and within a day the
 * entry later in the array first. Pure: the input is never reordered.
 */
export function recentPicks(list: readonly Expense[], limit = 4): Pick[] {
  if (limit <= 0) return [];
  const order = list
    .map((e, i) => ({ e, i }))
    .sort((a, b) => (a.e.day === b.e.day ? b.i - a.i : a.e.day < b.e.day ? 1 : -1));
  const seen = new Set<string>();
  const out: Pick[] = [];
  for (const { e } of order) {
    const key = JSON.stringify([e.category, e.note, e.minor]);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ category: e.category, note: e.note, minor: e.minor });
    if (out.length >= limit) break;
  }
  return out;
}

/** The note when there is one, otherwise the category name. */
export function pickLabel(p: Pick): string {
  return p.note.trim() ? p.note : CATEGORY_LABEL[p.category];
}
