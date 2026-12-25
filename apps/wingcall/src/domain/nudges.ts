import { addDays, dayOf, daysBetween, momentOf } from './days.ts';
import { LINES, NUDGE_KINDS, type NudgeKind } from './nudgeLines.ts';
import { usualHour, type NudgeMemory, type Planned } from './nudgeMemory.ts';
import { length } from './clock.ts';
import { report } from './report.ts';
import { isRunning } from './run.ts';
import { FIRST_HOUR, LAST_HOUR, type Settings } from './settings.ts';
import { buildTimeline, verdict } from './timeline.ts';
import type { Book, Day, House, Recital } from './types.ts';

export { NUDGE_KINDS, type NudgeKind };

export type Nudge = Planned & { readonly title: string; readonly body: string };

export const RULES = {
  /** Days between two of them, and after two in a row that nobody answered. */
  gap: 3,
  gapWhenIgnored: 7,
  /** Somebody who was just here needs no nudge. */
  afterVisit: 2,
  /** The same thing about the same recital again. */
  same: 7,
  /** How long before a recital there is something to do about it. */
  before: 21,
  /** The day after, or one of the two after that. */
  report: 3,
  /** Days without a visit after which there is nothing more. */
  silence: 21,
  ahead: 3,
} as const;
const EVENING = 18;

type Topic = {
  readonly kind: NudgeKind;
  readonly recitalId: string;
  readonly words: Readonly<Record<string, string>>;
};

const minutes = (s: number): string => `${Math.max(1, Math.round(Math.abs(s) / 60))} min`;
const ended = (late: number): string => {
  if (Math.abs(late) < 30) return 'ended on time';
  return `ended ${minutes(late)} ${late > 0 ? 'later' : 'earlier'} than planned`;
};

/** What is true of one recital on one day and worth saying. */
function topicOf(r: Recital, house: House, day: Day): Topic | null {
  if (r.sample) return null;
  const until = daysBetween(day, r.date);
  if (r.run) {
    const late = r.run.rehearsal || r.run.seen ? null : (report(r)?.endedLate ?? null);
    if (late === null || until >= 0 || until < -RULES.report) return null;
    return { kind: 'after', recitalId: r.id, words: { recital: r.name, ended: ended(late) } };
  }
  if (until < 1 || until > RULES.before) return null;
  const when = until === 1 ? 'tomorrow' : `in ${until} days`;
  const timeline = buildTimeline(r.items, house);
  const { guesses } = timeline;
  if (guesses > 0) {
    const acts = guesses === 1 ? '1 act' : `${guesses} acts`;
    return {
      kind: 'lengths',
      recitalId: r.id,
      words: { recital: r.name, when, acts, guess: length(house.rules.guess) },
    };
  }
  const { over } = verdict(r, timeline);
  if (over === null || over <= 0) return null;
  return { kind: 'over', recitalId: r.id, words: { recital: r.name, when, over: `${over} min` } };
}

const fill = (text: string, words: Topic['words']): string => {
  const full = text.replace(/\{(\w+)\}/g, (_, key: string) => words[key] ?? '');
  return full.charAt(0).toLocaleUpperCase() + full.slice(1);
};

type Past = Pick<Planned, 'kind' | 'recitalId' | 'line' | 'day'> & { readonly fate: string };

/** The line after the last one of its kind, so that the whole pool is heard before one comes back. */
function lineFor(kind: NudgeKind, past: readonly Past[]): number {
  const last = past.findLast((p) => p.kind === kind);
  return last ? (last.line + 1) % LINES[kind].length : 0;
}

export type NudgeInput = {
  readonly book: Book;
  readonly now: number;
  readonly memory: NudgeMemory;
  readonly settings: Settings;
};

/**
 * The next few nudges, as things stand. The app is closed when they are shown, so the days ahead are played through: each
 * one planned counts as ignored for the next. All of them are planned again after every change and every visit.
 */
export function planNudges({ book, now, memory, settings }: NudgeInput): readonly Nudge[] {
  if (memory.answer !== 'yes') return [];
  const today = dayOf(new Date(now));
  const lastVisit = memory.lastVisit ?? today;
  const own = book.recitals.filter((r) => !r.sample);
  if (own.some(isRunning)) return [];
  const busy = new Set(own.map((r) => r.date));
  const wanted = settings.hour ?? usualHour(memory.hours) ?? EVENING;
  const hour = Math.min(LAST_HOUR, Math.max(FIRST_HOUR, wanted));

  // Entries from days to come are left over from a clock that was set back.
  let past: readonly Past[] = memory.shown.filter((s) => s.day <= today);
  const plan: Nudge[] = [];
  for (
    let day = today;
    daysBetween(lastVisit, day) < RULES.silence && plan.length < RULES.ahead;
    day = addDays(day, 1)
  ) {
    const at = momentOf(day, hour * 60);
    if (at <= now || busy.has(day) || day === lastVisit) continue;
    const last = past.at(-1);
    const tired = past.length > 1 && past.slice(-2).every((p) => p.fate === 'ignored');
    const sinceLast = last ? daysBetween(last.day, day) : Infinity;
    const early =
      sinceLast < (tired ? RULES.gapWhenIgnored : RULES.gap) ||
      daysBetween(lastVisit, day) < RULES.afterVisit;
    const open = own
      .flatMap((r) => topicOf(r, book.house, day) ?? [])
      .filter((t) => settings.nudges[t.kind])
      // News of yesterday does not keep, so only the one-a-day rule and the back-off hold for it.
      .filter((t) =>
        t.kind === 'after' ? sinceLast >= (tired ? RULES.gapWhenIgnored : 1) : !early,
      )
      .filter((t) => {
        const same = past.findLast((p) => p.kind === t.kind && p.recitalId === t.recitalId);
        return !same || (t.kind !== 'after' && daysBetween(same.day, day) >= RULES.same);
      })
      .sort((a, b) => NUDGE_KINDS.indexOf(a.kind) - NUDGE_KINDS.indexOf(b.kind));
    const topic = open.find((t) => t.kind !== last?.kind) ?? open[0];
    if (!topic) continue;
    const { kind, recitalId, words } = topic;
    const line = lineFor(kind, past);
    const text = LINES[kind][line] ?? LINES[kind][0];
    if (!text) continue;
    plan.push({
      kind,
      recitalId,
      line,
      day,
      at,
      title: fill(text.title, words),
      body: fill(text.body, words),
    });
    past = [...past, { kind, recitalId, line, day, fate: 'ignored' }];
  }
  return plan;
}
