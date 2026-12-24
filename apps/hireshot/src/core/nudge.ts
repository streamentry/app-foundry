import { saySum } from './coin.ts';
import { closedAt, stageOf, type Hire } from './hire.ts';
import { LINES } from './lines.ts';
import type { Told, Waiting } from './memory.ts';
import { bytesOf, filesOf, progress } from './pairs.ts';
import { EARLIEST_HOUR, LATEST_HOUR, type NudgeKind, type Settings } from './settings.ts';
import { sayBytes } from './size.ts';
import { at, dayOf, daysBetween, plusDays, sayDay, type Day } from './time.ts';
import { count } from './words.ts';

export type Nudge = Waiting & { readonly title: string; readonly body: string };
export type NudgeAsk = {
  readonly hires: readonly Hire[];
  readonly settings: Settings;
  readonly now: number;
  readonly lastVisit: number;
  readonly usualHour: number | null;
  readonly ignored: number;
  /** Shown before, oldest first. */
  readonly told: readonly Told[];
};

/** Nothing changes while the app is closed, so a few are planned ahead. They are also the end of it. */
export const AHEAD = 6;
/** After this many days without a visit the phone stays quiet until the next one. */
export const SILENT_AFTER = 21;
/** The day before a return is best used after work, while there is still light to find the ratchet straps. */
const DEFAULT_HOUR = 17;
/** A word on the day before that comes after the usual hour: this many hours from now, if the day allows it. */
const SOON = 3;
const HOUR_MS = 3_600_000;
const GAP = 3;
const MOST_STRETCH = 5;
const AFTER_VISIT = 2;
const DEPOSIT_TIMES = 3;
const DEPOSIT_GAP = 7;
const OLD_AFTER = 90;
const OLD_GAP = 60;
const NAME = 40;

const short = (name: string): string =>
  name.length <= NAME ? name : `${name.slice(0, NAME - 1)}…`;

function values(hire: Hire, on: Day): Readonly<Record<string, string>> {
  const back = hire.backAt === null ? null : dayOf(hire.backAt);
  const closed = closedAt(hire);
  const day = closed ?? hire.backAt ?? hire.outDoneAt ?? hire.outAt;
  return {
    thing: short(hire.thing),
    firm: short(hire.firm),
    views: count(progress(hire).left, 'view'),
    date: sayDay(dayOf(day), on),
    days: count(back === null ? 0 : daysBetween(back, on), 'day'),
    sum: hire.deposit === null ? '' : saySum(hire.deposit),
    size: sayBytes(bytesOf(hire)),
    pictures: count(filesOf(hire).length, 'picture'),
  };
}
/** The hour on that day, or a later one when it is today and the hour has passed. Null when the day is over. */
function hourLeft(day: Day, hour: number, now: number): number | null {
  if (at(day, hour) > now) return hour;
  if (day !== dayOf(now)) return null;
  const next = new Date(now + SOON * HOUR_MS);
  const full = next.getHours() + (next.getMinutes() > 0 ? 1 : 0);
  return dayOf(next.getTime()) === day && full <= LATEST_HOUR
    ? Math.max(EARLIEST_HOUR, full)
    : null;
}
function phrase(kind: NudgeKind, hire: Hire, day: Day, hour: number, told: readonly Told[]): Nudge {
  const last = told.filter((t) => t.kind === kind).at(-1);
  const line = last === undefined ? 0 : (last.line + 1) % LINES[kind].length;
  const { title, body } = LINES[kind][line] ?? { title: '', body: '' };
  const known = values(hire, day);
  const fill = (words: string): string =>
    words.replace(/\{(\w+)\}/g, (_, key: string) => known[key] ?? '');
  return {
    kind,
    hire: hire.id,
    line,
    day,
    at: at(day, hour),
    title: fill(title),
    body: fill(body),
  };
}

/** One for each day before a return with views still to match, the nearest first. */
function dueNudges(ask: NudgeAsk, hour: number): readonly Nudge[] {
  if (!ask.settings.nudges.due) return [];
  const waiting = ask.hires
    .flatMap((hire) =>
      stageOf(hire) === 'away' && hire.dueAt !== null && progress(hire).left > 0
        ? [{ hire, dueAt: hire.dueAt }]
        : [],
    )
    .sort((a, b) => a.dueAt - b.dueAt);
  const last = plusDays(dayOf(ask.lastVisit), SILENT_AFTER);
  const plan: Nudge[] = [];
  for (const { hire, dueAt } of waiting) {
    const day = plusDays(dayOf(dueAt), -1);
    const time = hourLeft(day, hour, ask.now);
    const taken = plan.some((n) => n.day === day) || spokeOn(ask, day) || day > last;
    if (time !== null && !taken && plan.length < AHEAD)
      plan.push(phrase('due', hire, day, time, [...ask.told, ...plan]));
  }
  return plan;
}
const spokeOn = ({ told }: NudgeAsk, day: Day): boolean => told.some((t) => t.day === day);

function depositOn(ask: NudgeAsk, day: Day, told: readonly Told[]): Hire | undefined {
  if (!ask.settings.nudges.deposit) return undefined;
  return ask.hires
    .filter((hire) => {
      if (stageOf(hire) !== 'deposit' || hire.backAt === null) return false;
      const before = told.filter((t) => t.kind === 'deposit' && t.hire === hire.id);
      const last = before.at(-1);
      return (
        daysBetween(dayOf(hire.backAt), day) >= ask.settings.depositDays &&
        before.length < DEPOSIT_TIMES &&
        (last === undefined || daysBetween(last.day, day) >= DEPOSIT_GAP)
      );
    })
    .sort((a, b) => (a.backAt ?? 0) - (b.backAt ?? 0))[0];
}
function oldOn(ask: NudgeAsk, day: Day, told: readonly Told[]): Hire | undefined {
  if (!ask.settings.nudges.clear) return undefined;
  return ask.hires
    .filter((hire) => {
      const closed = closedAt(hire);
      const recent = told.some(
        (t) => t.kind === 'clear' && t.hire === hire.id && daysBetween(t.day, day) < OLD_GAP,
      );
      return (
        closed !== null &&
        !recent &&
        bytesOf(hire) > 0 &&
        daysBetween(dayOf(closed), day) >= OLD_AFTER
      );
    })
    .sort((a, b) => bytesOf(b) - bytesOf(a))[0];
}

/** Everything that should be waiting on the phone now. It takes the place of whatever waited before. */
export function planNudges(ask: NudgeAsk): readonly Nudge[] {
  const wish = ask.settings.hour ?? ask.usualHour ?? DEFAULT_HOUR;
  const hour = Math.min(LATEST_HOUR, Math.max(EARLIEST_HOUR, wish));
  const due = dueNudges(ask, hour);
  const visit = dayOf(ask.lastVisit);
  const others: Nudge[] = [];
  for (let n = AFTER_VISIT; n <= SILENT_AFTER && due.length + others.length < AHEAD; n += 1) {
    const day = plusDays(visit, n);
    const told = [...ask.told, ...others];
    const last = told.filter((t) => t.kind !== 'due').at(-1);
    const gap = GAP * Math.min(MOST_STRETCH, 1 + ask.ignored + others.length);
    const taken =
      at(day, hour) <= ask.now ||
      spokeOn(ask, day) ||
      due.some((d) => d.day === day) ||
      (last !== undefined && daysBetween(last.day, day) < gap);
    if (taken) continue;
    const deposit = depositOn(ask, day, told);
    const hire = deposit ?? oldOn(ask, day, told);
    if (hire !== undefined)
      others.push(phrase(deposit === undefined ? 'clear' : 'deposit', hire, day, hour, told));
  }
  return [...due, ...others].sort((a, b) => a.at - b.at);
}
