import { addDays, daysBetween, isDayKey } from './dates.ts';

export const MAX_DECKS = 100;
export const MAX_CARDS = 2000;
export const MAX_TEXT = 500;
export const MAX_DECK_NAME = 40;
export const DEFAULT_NEW_PER_DAY = 15;
const MIN_EASE = 1.3;
const MAX_INTERVAL = 365;

export type Grade = 'again' | 'good' | 'easy';

export interface Card {
  id: string;
  front: string;
  back: string;
  /** Day the card is next due, YYYY-MM-DD. A new card is due the day it was added. */
  due: string;
  /** Days between the last two reviews (0 while new or just failed). */
  interval: number;
  ease: number;
  /** Consecutive successful reviews. */
  reps: number;
  lapses: number;
  /** True once the card has been graded at least once. */
  seen: boolean;
  /** Day the card was first graded, YYYY-MM-DD. Absent on cards first graded before version 1.0.1. */
  introduced?: string;
}

export interface Deck { id: string; name: string; cards: Card[] }

export type FieldErrorCode = 'frontEmpty' | 'frontLong' | 'backEmpty' | 'backLong' | 'nameEmpty' | 'nameLong';

/** A validation error with a code the UI translates; the message stays English for logs and tests. */
export class FieldError extends RangeError {
  readonly code: FieldErrorCode;
  readonly max: number;
  constructor(code: FieldErrorCode, max: number, message: string) {
    super(message);
    this.name = 'FieldError';
    this.code = code;
    this.max = max;
  }
}

function clean(text: string, side: 'front' | 'back'): string {
  const t = text.trim().replace(/[ \t]+/g, ' ');
  if (!t) throw new FieldError(side === 'front' ? 'frontEmpty' : 'backEmpty', MAX_TEXT, `Write the ${side} of the card.`);
  if (t.length > MAX_TEXT) throw new FieldError(side === 'front' ? 'frontLong' : 'backLong', MAX_TEXT, `Keep the ${side} under ${MAX_TEXT + 1} characters.`);
  return t;
}

export function cleanDeckName(name: string): string {
  const n = name.trim().replace(/\s+/g, ' ');
  if (!n) throw new FieldError('nameEmpty', MAX_DECK_NAME, 'Give the deck a name.');
  if (n.length > MAX_DECK_NAME) throw new FieldError('nameLong', MAX_DECK_NAME, `Keep the name under ${MAX_DECK_NAME + 1} characters.`);
  return n;
}

export function makeCard(id: string, front: string, back: string, today: string): Card {
  if (!isDayKey(today)) throw new RangeError('Invalid day');
  return { id, front: clean(front, 'front'), back: clean(back, 'back'), due: today, interval: 0, ease: 2.5, reps: 0, lapses: 0, seen: false };
}

export function editCard(card: Card, front: string, back: string): Card {
  return { ...card, front: clean(front, 'front'), back: clean(back, 'back') };
}

/** Spaced repetition, SM-2 style, in whole days. A failed card is due again today. */
export function grade(card: Card, g: Grade, today: string): Card {
  if (!isDayKey(today)) throw new RangeError('Invalid day');
  if (g === 'again') {
    return { ...card, ...(card.seen ? {} : { introduced: today }), seen: true, reps: 0, interval: 0, lapses: card.lapses + 1, ease: Math.max(MIN_EASE, card.ease - 0.2), due: today };
  }
  const ease = g === 'easy' ? card.ease + 0.15 : card.ease;
  let interval: number;
  if (card.reps === 0) interval = g === 'easy' ? 3 : 1;
  else if (card.reps === 1) interval = g === 'easy' ? 6 : 3;
  else interval = Math.round(card.interval * ease * (g === 'easy' ? 1.3 : 1));
  interval = Math.min(MAX_INTERVAL, Math.max(card.interval + 1, interval));
  return { ...card, ...(card.seen ? {} : { introduced: today }), seen: true, reps: card.reps + 1, interval, ease, due: addDays(today, interval) };
}

export function isDue(card: Card, today: string): boolean {
  return daysBetween(card.due, today) >= 0;
}

export interface DueCount { review: number; fresh: number }

/** Cards due today, split into already-seen reviews and new cards. */
export function dueCount(deck: Deck, today: string): DueCount {
  let review = 0, fresh = 0;
  for (const c of deck.cards) if (isDue(c, today)) { if (c.seen) review++; else fresh++; }
  return { review, fresh };
}

/** What Study would serve from one deck today: every due review plus new cards up to `newLeft`. */
export function deckDue(deck: Deck, today: string, newLeft: number): number {
  const c = dueCount(deck, today);
  return c.review + Math.min(c.fresh, Math.max(0, newLeft));
}

/** New cards still allowed today: the daily limit minus cards first graded today (in any deck). */
export function newLeftToday(decks: readonly Deck[], today: string, newPerDay: number): number {
  let introduced = 0;
  for (const d of decks) for (const c of d.cards) if (c.introduced === today) introduced++;
  return Math.max(0, newPerDay - introduced);
}

/** Today's study queue: every due review, then up to `newLimit` new cards (pass newLeftToday(...)). Oldest-due first, stable. */
export function buildQueue(decks: readonly Deck[], today: string, newLimit = DEFAULT_NEW_PER_DAY): Card[] {
  const due = decks.flatMap((d) => d.cards).filter((c) => isDue(c, today));
  const reviews = due.filter((c) => c.seen).sort((a, b) => a.due.localeCompare(b.due));
  const fresh = due.filter((c) => !c.seen).slice(0, Math.max(0, newLimit));
  return [...reviews, ...fresh];
}

/** Splits pasted text into cards: one per line as `front - back`, `front<TAB>back` or `front;back`. */
export function parseBulk(text: string): { pairs: [string, string][]; skipped: number } {
  const pairs: [string, string][] = [];
  let skipped = 0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = /^(.+?)(?:\t| ; |;| - | – | — )(.+)$/.exec(line);
    const front = m?.[1]?.trim();
    const back = m?.[2]?.trim();
    if (front && back && front.length <= MAX_TEXT && back.length <= MAX_TEXT) pairs.push([front, back]);
    else skipped++;
  }
  return { pairs, skipped };
}

/** Distinct days studied, newest streak: consecutive days ending today (or yesterday if not yet studied today). */
export function streak(days: readonly string[], today: string): number {
  const set = new Set(days.filter(isDayKey));
  let day = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(day)) { n++; day = addDays(day, -1); }
  return n;
}

export function addStudyDay(days: readonly string[], today: string): string[] {
  if (days.includes(today)) return [...days];
  return [...days, today].sort().slice(-400);
}

/** Plain text of a deck, one `front - back` per line (the same shape parseBulk reads). */
export function deckToText(deck: Deck): string {
  return deck.cards.map((c) => `${c.front.replace(/\n/g, ' ')} - ${c.back.replace(/\n/g, ' ')}`).join('\n');
}

function parseCard(r: unknown): Card | null {
  if (typeof r !== 'object' || r === null) return null;
  const x = r as Record<string, unknown>;
  if (typeof x.id !== 'string' || !x.id) return null;
  if (typeof x.front !== 'string' || !x.front.trim() || x.front.length > MAX_TEXT) return null;
  if (typeof x.back !== 'string' || !x.back.trim() || x.back.length > MAX_TEXT) return null;
  if (typeof x.due !== 'string' || !isDayKey(x.due)) return null;
  const int = (v: unknown, min: number, max: number): number | null => (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : null);
  const interval = int(x.interval, 0, MAX_INTERVAL), reps = int(x.reps, 0, 10_000), lapses = int(x.lapses, 0, 10_000);
  if (interval === null || reps === null || lapses === null) return null;
  const ease = typeof x.ease === 'number' && x.ease >= MIN_EASE && x.ease <= 5 ? x.ease : 2.5;
  const base: Card = { id: x.id, front: x.front, back: x.back, due: x.due, interval, ease, reps, lapses, seen: x.seen === true };
  return typeof x.introduced === 'string' && isDayKey(x.introduced) ? { ...base, introduced: x.introduced } : base;
}

/** Validates saved decks; malformed decks or cards are dropped, duplicates removed. */
export function parseDecks(raw: unknown): Deck[] {
  if (!Array.isArray(raw)) return [];
  const deckIds = new Set<string>();
  const cardIds = new Set<string>();
  const out: Deck[] = [];
  let total = 0;
  for (const r of raw as unknown[]) {
    if (typeof r !== 'object' || r === null) continue;
    const x = r as Record<string, unknown>;
    if (typeof x.id !== 'string' || !x.id || deckIds.has(x.id)) continue;
    if (typeof x.name !== 'string' || !x.name.trim() || x.name.length > MAX_DECK_NAME) continue;
    deckIds.add(x.id);
    const cards: Card[] = [];
    for (const c of Array.isArray(x.cards) ? (x.cards as unknown[]) : []) {
      const card = parseCard(c);
      if (!card || cardIds.has(card.id) || total >= MAX_CARDS) continue;
      cardIds.add(card.id);
      cards.push(card);
      total++;
    }
    out.push({ id: x.id, name: x.name, cards });
    if (out.length >= MAX_DECKS) break;
  }
  return out;
}
