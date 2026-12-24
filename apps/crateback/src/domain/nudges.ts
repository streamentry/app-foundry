import { addDays, atHour, dayOf, daysBetween, type Day } from './days.ts';
import { cratesDue, holdings, lastStopDay, outNow, overdue } from './ledger.ts';
import type { Settings } from './settings.ts';
import type { Book } from './types.ts';

/**
 * Return reminders, planned as a pure function so every rule can be tested.
 *
 * At most one reminder is ever pending. It is about the book as it stands: crates that have waited past the
 * owner's limit, or a week with nothing booked while crates are out. A reminder names no customer, because a
 * lock screen is public.
 */
export type NudgeKind = 'overdue' | 'tally';

export type NudgeLine = { readonly title: string; readonly body: string };

export type NudgeValues = {
  readonly customers: number;
  readonly crates: number;
  /** Age of the oldest crate, or days since the last stop. */
  readonly days: number;
  /** The owner's waiting limit: every crate counted in an overdue line has been out this long or longer. */
  readonly limit: number;
};

export type FiredNudge = { readonly day: Day; readonly kind: NudgeKind; readonly line: number };

export type NudgeInput = {
  readonly book: Book;
  readonly now: number;
  readonly settings: Settings;
  /** Reminders already scheduled or shown, oldest first. */
  readonly history: readonly FiredNudge[];
  readonly lastOpenDay: Day;
  /** The hour the app is most often opened, if known. */
  readonly usualHour: number | null;
  readonly permitted: boolean;
};

export type PlannedNudge = FiredNudge & { readonly fireAt: number; readonly values: NudgeValues };

export const MIN_GAP_DAYS = 3;
export const TALLY_AFTER_DAYS = 7;
export const MAX_IGNORED = 2;
export const SILENCE_AFTER_DAYS = 21;
export const EARLIEST_HOUR = 8;
export const LATEST_HOUR = 20;
export const DEFAULT_HOUR = 10;

/**
 * Written by hand for a driver or owner who knows the round. Placeholders: {crates}, {customers}, {days},
 * {limit}, and the verbs {hold} (customers), {have} and {are} (crates).
 * Reviewed by a person before release (see QA-checklist.md, CB-19).
 */
export const LINES: Record<NudgeKind, readonly NudgeLine[]> = {
  overdue: [
    {
      title: 'Crates on a long holiday',
      body: '{crates} with {customers} {have} been out {limit} or more.',
    },
    {
      title: 'Worth a word at the door',
      body: '{customers} still {hold} {crates} from {limit} back or more.',
    },
    {
      title: 'The yard is short',
      body: '{crates} {have} not come home in {limit}. The list says where they are.',
    },
    { title: 'Before the next round', body: '{crates} past your limit, spread over {customers}.' },
    {
      title: 'Crates do not walk back',
      body: '{crates} out with {customers}, the oldest for {days}.',
    },
    { title: 'Collection list is ready', body: 'Oldest first: {crates} waiting with {customers}.' },
    {
      title: 'Somebody has a stack',
      body: '{crates} out for {limit} or longer. One look tells you who.',
    },
    {
      title: 'Past the limit you set',
      body: '{customers} {hold} {crates} out for {limit} or more.',
    },
  ],
  tally: [
    {
      title: 'Quiet week in the book',
      body: 'Nothing booked for {days}. {crates} still out with {customers}.',
    },
    {
      title: 'Is the book up to date?',
      body: '{days} without a stop, and {crates} out. Worth a minute.',
    },
    {
      title: 'The count from memory',
      body: 'After {days} it drifts. {crates} {are} on the book as out.',
    },
    {
      title: 'Any drops this week?',
      body: 'The last one booked was {days} ago. {crates} out with {customers}.',
    },
    {
      title: 'Book says {crates} out',
      body: 'No stop for {days}. If the van moved, the book did not.',
    },
    {
      title: 'A week or more since a stop',
      body: '{customers} {hold} {crates} as far as the book knows.',
    },
  ],
};

/** Phrasing a reminder must never use. Tested against every line. */
export const BANNED: readonly RegExp[] = [
  /!/,
  /we miss/,
  /come back/,
  /streak/,
  /don'?t forget/,
  /ready to/,
  /hurry|last chance|urgent/,
  /\p{Extended_Pictographic}/u,
];

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

export function renderLine(line: NudgeLine, v: NudgeValues): NudgeLine {
  const fill = (text: string): string =>
    text
      .replaceAll('{crates}', plural(v.crates, 'crate', 'crates'))
      .replaceAll('{customers}', plural(v.customers, 'customer', 'customers'))
      .replaceAll('{days}', plural(v.days, 'day', 'days'))
      .replaceAll('{limit}', plural(v.limit, 'day', 'days'))
      .replaceAll('{hold}', v.customers === 1 ? 'holds' : 'hold')
      .replaceAll('{have}', v.crates === 1 ? 'has' : 'have')
      .replaceAll('{are}', v.crates === 1 ? 'is' : 'are');
  const cap = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
  return { title: cap(fill(line.title)), body: cap(fill(line.body)) };
}

function fireHour(settings: Settings, usualHour: number | null): number {
  const wanted = settings.nudgeHour ?? usualHour ?? DEFAULT_HOUR;
  return Math.min(LATEST_HOUR, Math.max(EARLIEST_HOUR, wanted));
}

const later = (a: Day, b: Day): Day => (a >= b ? a : b);

function nextLine(kind: NudgeKind, history: readonly FiredNudge[]): number {
  const last = history.filter((h) => h.kind === kind).at(-1);
  return last === undefined ? 0 : (last.line + 1) % LINES[kind].length;
}

type Candidate = { readonly kind: NudgeKind; readonly day: Day; readonly values: NudgeValues };

function overdueCandidate(book: Book, earliest: Day, limit: number): Candidate | null {
  const waiting = holdings(book).filter((r) => r.oldestDay !== null);
  if (waiting.length === 0) return null;
  const firstDue =
    waiting.map((r) => addDays(r.oldestDay ?? earliest, limit)).sort()[0] ?? earliest;
  const day = later(earliest, firstDue);
  const rows = overdue(book, day, limit);
  if (rows.length === 0) return null;
  return {
    kind: 'overdue',
    day,
    values: {
      customers: rows.length,
      crates: cratesDue(
        book,
        rows.map((r) => r.customerId),
        day,
        limit,
      ),
      days: rows[0]?.days ?? limit,
      limit,
    },
  };
}

function tallyCandidate(book: Book, earliest: Day, limit: number): Candidate | null {
  const last = lastStopDay(book);
  const held = outNow(holdings(book));
  if (last === null || held.crates === 0) return null;
  const day = later(earliest, addDays(last, TALLY_AFTER_DAYS));
  return {
    kind: 'tally',
    day,
    values: {
      ...held,
      days: daysBetween(last, day),
      limit,
    },
  };
}

/** The one reminder to schedule now, or null. Call again whenever the book, the settings or the day changes. */
export function planNudge(input: NudgeInput): PlannedNudge | null {
  const { book, now, settings, history, lastOpenDay, usualHour, permitted } = input;
  if (!permitted || (!settings.nudgeOverdue && !settings.nudgeTally)) return null;
  const today = dayOf(new Date(now));
  const ignored = history.filter((h) => h.day > lastOpenDay && h.day <= today).length;
  if (ignored >= MAX_IGNORED) return null;

  const hour = fireHour(settings, usualHour);
  const lastFired = history.at(-1)?.day;
  let earliest = later(today, addDays(lastOpenDay, MIN_GAP_DAYS));
  if (lastFired !== undefined) earliest = later(earliest, addDays(lastFired, MIN_GAP_DAYS));
  if (earliest === today && atHour(today, hour) <= now) earliest = addDays(today, 1);

  const candidates = [
    settings.nudgeOverdue ? overdueCandidate(book, earliest, settings.overdueDays) : null,
    settings.nudgeTally ? tallyCandidate(book, earliest, settings.overdueDays) : null,
  ].filter((c): c is Candidate => c !== null);
  const pick = candidates.sort((a, b) =>
    a.day === b.day ? (a.kind === 'overdue' ? -1 : 1) : a.day < b.day ? -1 : 1,
  )[0];
  if (pick === undefined) return null;
  if (daysBetween(lastOpenDay, pick.day) > SILENCE_AFTER_DAYS) return null;
  return {
    kind: pick.kind,
    day: pick.day,
    line: nextLine(pick.kind, history),
    fireAt: atHour(pick.day, hour),
    values: pick.values,
  };
}
