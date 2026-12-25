import { at, between, dayOf, plus } from './days.ts';
import { countJob, isDone } from './checks.ts';
import { usualHour, type Memory, type Waiting } from './memory.ts';
import { LINES, type NudgeKind } from './nudgeLines.ts';
import type { Prefs } from './prefs.ts';
import type { Day, Job } from './types.ts';
import { count, open } from './words.ts';

/**
 * Plans the nudges for the time until the app is opened again. Nothing changes on the phone while the app is shut, so the
 * whole series can be planned at once: each one is rarer than the one before, and four weeks after the last visit it ends.
 */
export const EARLIEST = 8;
export const LATEST = 19;
const USUAL = 17;
/** Days to the next nudge: at first, after one that was not answered, after two or more. */
const STEPS = [3, 7, 14] as const;
const SILENT_AFTER = 28;
const REST_DAYS = 30;
const LEFT_FOR = 2;
const UNSENT_FOR = 3;
const WORTH_A_COPY = 40;

export type NudgeInput = {
  readonly jobs: readonly Job[];
  readonly prefs: Prefs;
  readonly memory: Memory;
  readonly now: number;
  /** The phone's own permission. */
  readonly allowed: boolean;
};

type Reason = {
  readonly kind: NudgeKind;
  readonly subject: string;
  readonly from: Day;
  readonly fill: (day: Day) => Readonly<Record<string, string>>;
};

function reasons({ jobs, prefs, memory, now }: NudgeInput): Reason[] {
  const own = jobs.filter((j) => !j.sample).sort((a, b) => b.changedAt - a.changedAt);
  const list: Reason[] = [];
  for (const job of own) {
    const { mapped, modules } = countJob(job);
    if (mapped === 0) continue;
    const changed = dayOf(new Date(job.changedAt));
    if (!isDone(job))
      list.push({
        kind: 'gaps',
        subject: `gaps:${job.id}`,
        from: plus(changed, LEFT_FOR),
        fill: (day) => ({ open: open(job), days: count(between(changed, day), 'day') }),
      });
    else if (job.sentAt === null || job.sentAt < job.changedAt)
      list.push({
        kind: 'unsent',
        subject: `unsent:${job.id}`,
        from: plus(changed, UNSENT_FOR),
        fill: () => ({ modules: count(modules, 'module') }),
      });
  }
  // Only jobs that were begun after the last backup, because of those it is certain that no serial is in it.
  const fresh = own.filter((j) => j.madeAt > (memory.copiedAt ?? -1));
  const serials = fresh.reduce((n, j) => n + countJob(j).mapped, 0);
  if (serials >= WORTH_A_COPY)
    list.push({
      kind: 'copy',
      subject: 'copy',
      from: dayOf(new Date(now)),
      fill: () => ({ serials: count(serials, 'serial') }),
    });
  return list.filter((r) => prefs[r.kind]);
}

const later = (...days: Day[]): Day => days.reduce((a, b) => (a > b ? a : b));

export function planNudges(input: NudgeInput): Waiting[] {
  const { prefs, memory, now, allowed } = input;
  if (!allowed || memory.answer !== 'yes') return [];
  const today = dayOf(new Date(now));
  const visited = memory.lastVisit ?? today;
  const wish = prefs.hour ?? usualHour(memory.hours) ?? USUAL;
  const hour = Math.min(LATEST, Math.max(EARLIEST, wish));

  // A time still to come was written by a clock that was wrong.
  const said = memory.past
    .filter((p) => p.at <= now)
    .map((p) => ({ ...p, day: dayOf(new Date(p.at)) }));
  let ignored = said.length - 1 - said.findLastIndex((p) => p.answered);
  let before = said.at(-1)?.day ?? null;
  const left = reasons(input);
  const plan: Waiting[] = [];
  const all = (): readonly { kind: NudgeKind; line: number; subject: string; day: Day }[] => [
    ...said,
    ...plan,
  ];

  while (left.length > 0) {
    const step = STEPS[Math.min(ignored, STEPS.length - 1)] ?? STEPS[0];
    let first = plus(plan.length === 0 ? visited : (before ?? visited), step);
    if (before !== null) first = later(first, plus(before, step));
    if (at(first, hour) <= now) first = plus(today, 1);
    const last = all().at(-1)?.kind;
    const choices = left
      .map((reason) => {
        const rested = all().findLast((p) => p.subject === reason.subject)?.day;
        const day = later(
          first,
          reason.from,
          rested === undefined ? first : plus(rested, REST_DAYS),
        );
        return { reason, day, again: reason.kind === last };
      })
      .sort((a, b) => a.day.localeCompare(b.day) || Number(a.again) - Number(b.again));
    const choice = choices[0];
    if (choice === undefined || between(visited, choice.day) > SILENT_AFTER) break;
    const { reason, day } = choice;
    const { kind, subject } = reason;
    const lineBefore = all().findLast((p) => p.kind === kind)?.line ?? -1;
    const line = (lineBefore + 1) % LINES[kind].length;
    const words = reason.fill(day);
    const say = (text: string): string => {
      const full = text.replace(/\{(\w+)\}/g, (_, name: string) => words[name] ?? '');
      return full.charAt(0).toUpperCase() + full.slice(1);
    };
    const { title, body } = LINES[kind][line] ?? { title: '', body: '' };
    const when = { at: at(day, hour), day, hour };
    plan.push({ ...when, kind, line, subject, title: say(title), body: say(body) });
    left.splice(left.indexOf(reason), 1);
    before = day;
    ignored += 1;
  }
  return plan;
}
