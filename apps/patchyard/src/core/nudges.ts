import { workOut } from './cutlist.ts';
import { areaText, fabricText, sizeText } from './measure.ts';
import type { Plan } from './plan.ts';
import { nextCut, tallyOf } from './progress.ts';
import { counted, stripCount } from './words.ts';

/** `cut`: a quilt that is partly cut. `shop`: a plan with nothing cut, so the cloth may not be bought yet. */
export type NudgeKind = 'cut' | 'shop';
export const NUDGE_KINDS: readonly NudgeKind[] = ['cut', 'shop'];
export interface NudgePrefs {
  readonly cut: boolean;
  readonly shop: boolean;
  /** Null follows the hour the app is usually opened. */
  readonly hour: number | null;
}
export interface SentNudge {
  readonly kind: NudgeKind;
  readonly line: number;
  readonly at: number;
  readonly planId: string;
}
export interface Nudge extends SentNudge {
  readonly title: string;
  readonly body: string;
}
export interface NudgeLog {
  readonly planned: readonly SentNudge[];
  readonly history: readonly SentNudge[];
  readonly ignored: number;
}
export const EMPTY_LOG: NudgeLog = { planned: [], history: [], ignored: 0 };

const DAY = 86_400_000;
const GAP = 3 * DAY;
const SILENCE = 21 * DAY;
/** Days after the last visit, so the gaps are 3, 5 and 9 days. */
const OFFSETS = [3, 8, 17] as const;
const TIRED = 3;
const TIRED_OFFSETS = [7] as const;
/** Without a chosen hour or a habit. */
const DEFAULT_HOUR = 10;
export const EARLIEST_HOUR = 8;
export const LATEST_HOUR = 20;
const SATURDAY = 6;

/** Voice: a friend at the next table. Dry, exact, and always about this plan. */
export const LINES: Readonly<
  Record<NudgeKind, readonly { readonly title: string; readonly body: string }[]>
> = {
  cut: [
    {
      title: '{plan}: next cut',
      body: '{strips} of {fabric}, {width} wide. One album side, maybe less.',
    },
    { title: 'Where you stopped', body: '{plan}. {fabric} comes next: {strips}, {width} wide.' },
    {
      title: '{plan}: {cut} of {total} cut',
      body: 'The next line is {strips} of {fabric}, {width} wide.',
    },
    {
      title: 'Set the ruler to {width}',
      body: '{strips} of {fabric}, and {plan} moves on by a line.',
    },
    {
      title: 'If the table is clear',
      body: '{plan} still wants {strips} of {fabric}, {width} wide.',
    },
    { title: '{left} to go', body: '{plan}. The first is {fabric}, {width} wide.' },
    {
      title: 'You had a number in your head',
      body: 'It was {width}. {strips} of {fabric}, for {plan}.',
    },
    {
      title: 'Sharp blade, one line',
      body: '{strips} of {fabric} for {plan}. The ruler goes to {width} and stays there.',
    },
  ],
  shop: [
    {
      title: '{amount} of {fabric}',
      body: 'For {plan}. Now it is written down where you will see it.',
    },
    {
      title: 'If you pass the fabric shop',
      body: '{plan} needs {amount} of {fabric}. The rest of the list is in the app.',
    },
    {
      title: '{plan} is all arithmetic so far',
      body: 'It starts being a quilt at {amount} of {fabric}.',
    },
    {
      title: 'Check the stash first',
      body: 'A piece of {fabric}, {amount} long, gets {plan} started.',
    },
    {
      title: 'Today’s number is {amount}',
      body: 'That is the {fabric} for {plan}, rounded up the way a shop cuts it.',
    },
    {
      title: 'The list is ready when the cloth is',
      body: '{plan} wants {amount} of {fabric} before anything else.',
    },
    {
      title: 'Before you guess at the counter',
      body: '{plan} takes {amount} of {fabric}. The rounding is done.',
    },
    {
      title: 'A quilt in two numbers',
      body: '{plan}: {size} finished, {amount} of {fabric} to begin with.',
    },
  ],
};

export const MAX_VISITS = 14;
/** A habit needs this many days with an opening, and at least two of them close together. */
const HABIT_DAYS = 3;
const HOURS_A_DAY = 24;

/** Remembers the first opening of each day. */
export function recordVisit(visits: readonly number[], now: number): readonly number[] {
  const last = visits.at(-1);
  if (last !== undefined && new Date(last).toDateString() === new Date(now).toDateString())
    return visits;
  return [...visits, now].slice(-MAX_VISITS);
}

/** The local hour with most openings within an hour of it, or null when there is no habit yet. */
export function usualHour(visits: readonly number[]): number | null {
  if (visits.length < HABIT_DAYS) return null;
  const hours = visits.map((v) => new Date(v).getHours());
  const apart = (a: number, b: number): number =>
    Math.min(Math.abs(a - b), HOURS_A_DAY - Math.abs(a - b));
  const near = (h: number, reach: number): number =>
    hours.filter((x) => apart(x, h) <= reach).length;
  const best = hours.reduce((a, b) =>
    (near(b, 1) - near(a, 1) || near(b, 0) - near(a, 0)) > 0 ? b : a,
  );
  return near(best, 1) >= 2 ? best : null;
}

/** The chosen hour on this day, or the next day when it has passed. Never in quiet hours. */
function atHour(ms: number, hour: number): number {
  const d = new Date(ms);
  d.setHours(Math.min(LATEST_HOUR, Math.max(EARLIEST_HOUR, Math.round(hour))), 0, 0, 0);
  if (d.getTime() < ms) d.setDate(d.getDate() + 1);
  return d.getTime();
}

function onSaturday(ms: number): number {
  const d = new Date(ms);
  d.setDate(d.getDate() + ((SATURDAY - d.getDay() + 7) % 7));
  return d.getTime();
}

const TITLE_NAME = 24;
function brief(name: string): string {
  const letters = [...name];
  if (letters.length <= TITLE_NAME) return name;
  const cut = letters.slice(0, TITLE_NAME - 1).join('');
  const word = cut.lastIndexOf(' ');
  return `${(word > 0 ? cut.slice(0, word) : cut).trimEnd()}…`;
}

interface Reason {
  readonly kind: NudgeKind;
  readonly plan: Plan;
  readonly facts: Readonly<Record<string, string>>;
}

/** What is true of a plan right now, or null when there is nothing to say. */
function reasonFor(plan: Plan): Reason | null {
  const result = workOut(plan);
  const { cut, total } = tallyOf(plan, result);
  const next = nextCut(result, plan.cut);
  if (!next) return null;
  const { system, name } = plan;
  if (cut > 0) {
    return {
      kind: 'cut',
      plan,
      facts: {
        plan: name,
        fabric: next.fabric.name,
        strips: stripCount(next.line),
        width: sizeText(next.line.stripWidth, system),
        cut: String(cut),
        total: String(total),
        left: counted(total - cut, 'cut'),
      },
    };
  }
  const most = [...result.fabrics].sort((x, y) => y.buy - x.buy)[0]!;
  return {
    kind: 'shop',
    plan,
    facts: {
      plan: name,
      fabric: most.fabric.name,
      amount: fabricText(most.buy, system),
      size: areaText(result.grid.width, result.grid.height, system),
    },
  };
}

/** One pass, so a name that looks like a placeholder is copied as it is. */
const fill = (s: string, facts: Readonly<Record<string, string>>): string =>
  s.replace(/\{(\w+)\}/g, (whole, key: string) => facts[key] ?? whole);

function write(reason: Reason, line: number, at: number): Nudge {
  const { title, body } = LINES[reason.kind][line]!;
  const short = brief(reason.plan.name);
  const full =
    short !== reason.plan.name && !body.includes('{plan}') ? `${reason.plan.name}. ` : '';
  return {
    kind: reason.kind,
    line,
    at,
    planId: reason.plan.id,
    title: fill(title, { ...reason.facts, plan: short }),
    body: full + fill(body, reason.facts),
  };
}

export interface NudgeInput {
  readonly plans: readonly Plan[];
  readonly prefs: NudgePrefs;
  /** The visit this is planned on. */
  readonly now: number;
  readonly log: NudgeLog;
  /** Recent openings, for the usual hour. */
  readonly visits?: readonly number[];
}

/**
 * Everything to schedule until the next visit. Called on every visit and after every change, with the previous plan
 * cancelled first, so a reminder can only be about something that is still true.
 */
export function planNudges({ plans, prefs, now, log, visits = [] }: NudgeInput): readonly Nudge[] {
  const hour = prefs.hour ?? usualHour(visits) ?? DEFAULT_HOUR;
  const reasons = [...plans]
    .sort((x, y) => (y.lastCutAt ?? y.updatedAt) - (x.lastCutAt ?? x.updatedAt))
    .map(reasonFor)
    .filter((r) => r !== null)
    .filter((r) => prefs[r.kind]);
  const out: Nudge[] = [];
  const last = (match: (n: SentNudge) => boolean): SentNudge | undefined =>
    [...log.history, ...out].reverse().find(match);
  for (const offset of log.ignored >= TIRED ? TIRED_OFFSETS : OFFSETS) {
    const before = last(() => true);
    const earliest = Math.max(now + offset * DAY, before ? before.at + GAP : 0);
    const options = reasons
      .map((reason) => {
        const said = last((n) => n.kind === reason.kind && n.planId === reason.plan.id)?.at ?? 0;
        const day = atHour(earliest, hour);
        return { reason, said, at: reason.kind === 'shop' ? onSaturday(day) : day };
      })
      .filter((o) => o.at <= now + SILENCE);
    // The reason that did not go last gets its turn; then the soonest; then the plan mentioned longest ago; then the
    // most recent plan.
    const turn = (o: { reason: Reason }): number => (o.reason.kind === before?.kind ? 1 : 0);
    const [pick] = options.sort((x, y) => turn(x) - turn(y) || x.at - y.at || x.said - y.said);
    if (!pick) break;
    const previous = last((n) => n.kind === pick.reason.kind);
    out.push(
      write(
        pick.reason,
        previous ? (previous.line + 1) % LINES[pick.reason.kind].length : 0,
        pick.at,
      ),
    );
  }
  return out;
}

const HISTORY = 20;

/** Called on every visit: moves what has gone out into the history and decides whether it was answered or ignored. */
export function settleNudges(log: NudgeLog, now: number): NudgeLog {
  const sent = log.planned
    .filter((n) => n.at <= now)
    .map(({ kind, line, at, planId }): SentNudge => ({ kind, line, at, planId }));
  const latest = sent.at(-1);
  if (!latest) return { ...log, planned: [] };
  return {
    planned: [],
    history: [...log.history, ...sent].slice(-HISTORY),
    ignored: now - latest.at <= DAY ? 0 : log.ignored + sent.length,
  };
}
