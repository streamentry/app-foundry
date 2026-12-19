import { addDays, daysBetween } from './dates.ts';
import type { Deck } from './domain.ts';

export interface NextStudy { day: string; count: number }

/** The next day after today with cards to study, and how many: reviews due by that day plus new cards up to the daily limit.
 *  Unseen cards are always available tomorrow (they wait only because of today's limit). Null when there are no cards. */
export function nextStudy(decks: readonly Deck[], today: string, newPerDay: number): NextStudy | null {
  const cards = decks.flatMap((d) => d.cards);
  const unseen = cards.filter((c) => !c.seen).length;
  const seen = cards.filter((c) => c.seen);
  if (unseen > 0 && newPerDay > 0) {
    const day = addDays(today, 1);
    const reviews = seen.filter((c) => daysBetween(c.due, day) >= 0).length;
    return { day, count: reviews + Math.min(unseen, newPerDay) };
  }
  const future = seen.filter((c) => daysBetween(today, c.due) > 0).map((c) => c.due);
  if (future.length === 0) return null;
  const day = future.reduce((a, b) => (daysBetween(a, b) < 0 ? b : a));
  const count = seen.filter((c) => daysBetween(c.due, day) >= 0).length;
  return { day, count };
}

/** "tomorrow" or "in N days" (N >= 2). Days <= today return "today". */
export function whenLabel(day: string, today: string): string {
  const diff = daysBetween(today, day);
  if (diff <= 0) return 'today';
  if (diff === 1) return 'tomorrow';
  return `in ${diff} days`;
}
