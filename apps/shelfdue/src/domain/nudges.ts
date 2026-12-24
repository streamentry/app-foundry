import { addDays, dayOf, monthOf, monthWord, shiftMonth, type Day } from './dates.ts';
import { monthLosses } from './losses.ts';
import { standings } from './shop.ts';
import {
  MAX_HOUR,
  MIN_HOUR,
  type NudgeKind,
  type NudgeLog,
  type NudgePrefs,
  type Planned,
} from './settings.ts';
import type { Shop } from './types.ts';
import { walkOn, type Walk } from './walk.ts';

/**
 * Notes about the shop's own log. Everything is planned while the app is open and stays true until it is opened
 * again, because only the owner changes the log. Every figure and name in a line is computed for the day the note
 * is delivered. Voice: someone who has worked a shop floor. Short, dry, exact numbers, no cheer, no blame.
 */
export interface Note extends Planned {
  readonly title: string;
  readonly body: string;
}

/** After this long without opening the app, nothing more is planned. */
export const SILENCE_DAYS = 21;
/** Days between one walk note and the next when none is answered: next day with jobs, then 2 later, then 4. */
export const WALK_GAPS: readonly number[] = [1, 2, 4];
/** How long the log may sit empty before the one note about it. */
export const QUIET_DAYS = 5;
/** Last month's losses are announced on one of the first days of a month. */
export const MONTH_NOTE_UNTIL = 3;

const units = (n: number): string => (n === 1 ? '1 unit' : `${n} units`);
const batches = (n: number): string => (n === 1 ? '1 batch' : `${n} batches`);
const jobs = (n: number): string => (n === 1 ? '1 job' : `${n} jobs`);

export interface WalkFacts {
  /** Batches with something to do. */
  readonly n: number;
  /** Of those, batches past their date. */
  readonly pull: number;
  /** The first section on the walk with anything to do. */
  readonly first: string;
  /** The first section on the walk with something to pull; empty when nothing is. */
  readonly pullAt: string;
}
/** Days with markdowns only. */
export const WALK_LINES: readonly ((f: WalkFacts) => string)[] = [
  (f) => `${batches(f.n)} on today's walk. ${f.first} first.`,
  (f) => `${batches(f.n)} to look at today, starting in ${f.first}.`,
  (f) => `Sticker gun out. ${batches(f.n)} due, ${f.first} first.`,
  (f) => `Nothing to pull, ${jobs(f.n)} to mark down. ${f.first} is the first stop.`,
  (f) => `Dates don't wait for a quiet day. ${batches(f.n)} due, ${f.first} first.`,
  (f) => `Today's round is ${jobs(f.n)} long and starts at ${f.first}.`,
];
/** Days with something past its date. */
export const PULL_LINES: readonly ((f: WalkFacts) => string)[] = [
  (f) => `${batches(f.pull)} past the date and still on the log. ${f.pullAt} has one.`,
  (f) => `${batches(f.pull)} to pull today. ${jobs(f.n)} in all.`,
  (f) => `Pull list: ${f.pull}. Markdown list: ${f.n - f.pull}. The walk starts at ${f.first}.`,
  (f) => `Out of days: ${batches(f.pull)}. They come off first. ${jobs(f.n)} today.`,
  (f) => `There is a pull waiting in ${f.pullAt}. ${jobs(f.n)} on the list.`,
  (f) => `${batches(f.pull)} went past the date. ${jobs(f.n)} today, from ${f.first} on.`,
];

export interface MonthFacts {
  readonly month: string;
  readonly pulled: number;
  /** The product with the most units pulled. */
  readonly product: string;
  readonly products: number;
}
export const MONTH_LINES: readonly ((f: MonthFacts) => string)[] = [
  (f) => `${f.month}: ${units(f.pulled)} pulled. ${f.product} more than any other.`,
  (f) => `${f.month} closed with ${units(f.pulled)} written off. ${f.product} led the list.`,
  (f) => `${units(f.pulled)} came off the shelf unsold in ${f.month}. Losses shows which.`,
  (f) =>
    `${f.month} is in: ${units(f.pulled)} pulled across ${f.products === 1 ? '1 product' : `${f.products} products`}.`,
  (f) => `The ${f.month} tally is ready. ${f.product} lost the most units to its date.`,
  (f) => `${f.month}'s dates cost ${units(f.pulled)}. Worth a look before the next order.`,
];

export const QUIET_LINES: readonly (() => string)[] = [
  () => `The log shows an empty shelf. If that's not the shop, a delivery went unlogged.`,
  () => `Nothing dated in the log right now. Next delivery: four digits a batch.`,
  () => `No open batches in here. Either it all sold or the log fell behind.`,
  () => `Shelfdue has nothing to watch. Log the next delivery and it will.`,
  () => `An empty log can't warn you. The next crate takes a minute to enter.`,
  () => `Zero batches on the books. The shelves probably disagree.`,
];

/** The line `step` places after `last` in a pool of `size`. Consecutive steps never give the same line. */
export const rotate = (last: number, size: number, step = 0): number =>
  (((last + 1 + step) % size) + size) % size;

const clampHour = (h: number): number => Math.min(MAX_HOUR, Math.max(MIN_HOUR, Math.round(h)));
/** The note hour on a day, in this phone's time. */
const hourOn = (day: Day, hour: number): number =>
  new Date(
    Number(day.slice(0, 4)),
    Number(day.slice(5, 7)) - 1,
    Number(day.slice(8, 10)),
    clampHour(hour),
  ).getTime();

export interface PlanInput {
  readonly shop: Shop;
  readonly prefs: NudgePrefs;
  readonly now: number;
  /** When the app was last opened; planning happens at that moment or soon after. */
  readonly lastOpenAt: number;
  /** Settled: `lastLine` names the lines last delivered. */
  readonly log: NudgeLog;
}
export interface Plan {
  /** At most one note a day, soonest first. */
  readonly notes: readonly Note[];
  readonly log: NudgeLog;
}

export function walkFacts(walk: Walk): WalkFacts {
  return {
    n: walk.total,
    pull: walk.pull,
    first: walk.stops[0]?.section.name ?? '',
    pullAt: walk.stops.find((s) => s.lines.some((l) => l.need === 'pull'))?.section.name ?? '',
  };
}

function walkNote(day: Day, walk: Walk, hour: number, line: number): Note {
  const pool = walk.pull > 0 ? PULL_LINES : WALK_LINES;
  return {
    kind: 'walk',
    at: hourOn(day, hour),
    tag: day,
    line,
    title: walk.pull > 0 ? `${walk.pull} to pull today` : `${walk.total} to mark down today`,
    body: pool[line % pool.length]!(walkFacts(walk)),
  };
}

function monthNote(shop: Shop, month: string, day: Day, hour: number, line: number): Note | null {
  const losses = monthLosses(shop, month);
  const top = [...losses.byProduct].sort(
    (a, b) => b.pulledUnits - a.pulledUnits || a.product.name.localeCompare(b.product.name),
  )[0];
  if (!top || losses.pulledUnits === 0) return null;
  return {
    kind: 'month',
    at: hourOn(day, hour),
    tag: month,
    line,
    title: `${monthWord(month)} losses`,
    body: MONTH_LINES[line % MONTH_LINES.length]!({
      month: monthWord(month),
      pulled: losses.pulledUnits,
      product: top.product.name,
      products: losses.byProduct.length,
    }),
  };
}

/**
 * Plans every note from now until the silence limit. Walk notes thin out (WALK_GAPS) and then stop; the month and
 * quiet notes go out once each. Lines follow on from the last one delivered, so no line is heard twice running.
 */
export function planNudges(input: PlanInput): Plan {
  const { shop, prefs, now, lastOpenAt, log } = input;
  const today = dayOf(now);
  const lastDay = addDays(dayOf(lastOpenAt), SILENCE_DAYS);
  const byDay = new Map<Day, Note>();

  if (prefs.walk) {
    let from = addDays(today, WALK_GAPS[0]!);
    for (let i = 0; i < WALK_GAPS.length; i += 1) {
      let found: { day: Day; walk: Walk } | null = null;
      for (let day = from; day <= lastDay; day = addDays(day, 1)) {
        const walk = walkOn(shop, day);
        if (walk.total > 0) {
          found = { day, walk };
          break;
        }
      }
      if (!found) break;
      const line = rotate(log.lastLine.walk, WALK_LINES.length, i);
      byDay.set(found.day, walkNote(found.day, found.walk, prefs.hour, line));
      from = addDays(found.day, WALK_GAPS[i + 1] ?? 0);
    }
  }

  if (prefs.month) {
    const month = monthOf(today);
    const before = shiftMonth(month, -1);
    const line = rotate(log.lastLine.month, MONTH_LINES.length);
    // Opened early in a month before the note went out: it is still due, later today.
    const early = Number(today.slice(8, 10)) <= MONTH_NOTE_UNTIL && log.monthSent !== before;
    const late = early ? monthNote(shop, before, today, prefs.hour, line) : null;
    const first = `${shiftMonth(month, 1)}-01`;
    const next =
      first <= lastDay && log.monthSent !== month
        ? monthNote(shop, month, first, prefs.hour, late ? rotate(line, MONTH_LINES.length) : line)
        : null;
    // The month's own note takes the day; the walk is on the first screen when it is opened.
    if (late && late.at > now) byDay.set(today, late);
    if (next) byDay.set(first, next);
  }

  if (prefs.quiet && shop.products.length > 0) {
    const all = standings(shop);
    const open = shop.batches.some((b) => !all.get(b.id)?.closed);
    const newest = shop.batches.reduce((max, b) => Math.max(max, b.addedAt), 0);
    const tag = String(newest);
    const day = addDays(today, QUIET_DAYS);
    if (!open && log.quietSent !== tag && day <= lastDay && !byDay.has(day)) {
      const line = rotate(log.lastLine.quiet, QUIET_LINES.length);
      byDay.set(day, {
        kind: 'quiet',
        at: hourOn(day, prefs.hour),
        tag,
        line,
        title: 'Nothing on the log',
        body: QUIET_LINES[line]!(),
      });
    }
  }

  const notes = [...byDay.values()].filter((n) => n.at > now).sort((a, b) => a.at - b.at);
  return {
    notes,
    log: { ...log, planned: notes.map(({ kind, at, tag, line }) => ({ kind, at, tag, line })) },
  };
}

/**
 * Called before planning again. Notes whose time has passed were delivered (or fell due over the open app):
 * their lines become the last ones heard, and the once-only kinds are remembered so they are not sent twice.
 */
export function settleNudges(log: NudgeLog, now: number): NudgeLog {
  let { monthSent, quietSent } = log;
  const lastLine = { ...log.lastLine };
  for (const p of [...log.planned].sort((a, b) => a.at - b.at)) {
    if (p.at > now) continue;
    lastLine[p.kind] = p.line;
    if (p.kind === 'month') monthSent = p.tag;
    if (p.kind === 'quiet') quietSent = p.tag;
  }
  return { ...log, lastLine, monthSent, quietSent, planned: [] };
}

export const NUDGE_KINDS: readonly NudgeKind[] = ['walk', 'month', 'quiet'];
