import { addDays, atHour, daysBetween, type Day } from './days.ts';
import { writeOrder } from './grain.ts';
import { compare, orderedShort, typicalCount, type Job } from './job.ts';
import { LINES } from './lines.ts';
import { FIRST_HOUR, LAST_HOUR, type Settings } from './settings.ts';

export const KINDS = ['order', 'cut', 'measure'] as const;
export type Kind = (typeof KINDS)[number];

/** What is remembered of a nudge. */
export type Slip = {
  readonly kind: Kind;
  readonly subject: string;
  readonly line: number;
  readonly day: Day;
  readonly at: number;
};
export type Nudge = Slip & { readonly title: string; readonly body: string };

export const RULES = {
  quotedFor: 4,
  orderedFor: 10,
  unmeasuredFor: 3,
  /** Somebody who was just here needs no nudge. */
  afterVisit: 2,
  /** Days between two nudges. Doubles within a series, and again for each one that was ignored. */
  gap: 3,
  /** This many ignored in a row, and there are none until a nudge setting is touched. */
  enough: 4,
  /** No nudge from this day on after the last visit. */
  silence: 21,
  sameSubject: 45,
  /** Waiting on the phone at one time. */
  most: 3,
} as const;
/** With no habit to go by: when the workshop sweeps up. */
const SWEEPING_UP = 17;
const LONGEST_NAME = 30;

type Reason = { readonly kind: Kind; readonly job: Job; readonly from: Day };
/** What a job could be nudged about, going by its stage alone. Nothing is laid out for that. */
function reasonFor(job: Job): Reason | null {
  const { stage, stageOn, touchedOn } = job;
  if (stage === 'quoted') return { kind: 'order', job, from: addDays(stageOn, RULES.quotedFor) };
  if (stage === 'ordered') return { kind: 'cut', job, from: addDays(stageOn, RULES.orderedFor) };
  if (stage === 'draft' && typicalCount(job) > 0)
    return { kind: 'measure', job, from: addDays(touchedOn, RULES.unmeasuredFor) };
  return null;
}

/** The length a line may name. Null when nothing true can be said: no layout, or too little was ordered. */
function lengthOf({ kind, job }: Reason): string | null {
  const { chosen } = compare(job);
  if (!chosen.ok || chosen.order === 0) return null;
  if (kind !== 'cut') return writeOrder(chosen.order, job.ruler);
  if (job.ordered === null || orderedShort(job) > 0) return null;
  return writeOrder(job.ordered, job.ruler);
}

function shortName(name: string): string {
  const letters = [...name.trim().replace(/\s+/g, ' ')];
  return letters.length > LONGEST_NAME
    ? `${letters
        .slice(0, LONGEST_NAME - 1)
        .join('')
        .trim()}…`
    : letters.join('');
}
function fill(text: string, { job }: Reason, length: string, day: Day): string {
  const typical = typicalCount(job);
  const words: Readonly<Record<string, string>> = {
    job: shortName(job.name),
    length,
    days: String(daysBetween(job.stageOn, day)),
    sizes: `${typical} typical ${typical === 1 ? 'size' : 'sizes'}`,
  };
  return text.replace(/\{(\w+)\}/g, (_, word: string) => words[word] ?? '');
}

export type Outlook = {
  readonly jobs: readonly Job[];
  readonly now: number;
  readonly today: Day;
  readonly lastVisit: Day;
  readonly usualHour: number | null;
  readonly settings: Settings;
  /** Nudges that have been shown, oldest first. */
  readonly history: readonly Slip[];
  /** How many in a row were not followed by a visit. */
  readonly ignored: number;
  readonly allowed: boolean;
};

/**
 * The next few nudges if nobody opens the app until then. While it is closed no job can change, so all of them stay true;
 * at every visit and every change they are thrown away and worked out again.
 */
export function planSeries(o: Outlook): Nudge[] {
  if (!o.allowed || o.ignored >= RULES.enough) return [];
  const past = o.history.filter((s) => s.day <= o.today);
  const reasons = o.jobs
    .map(reasonFor)
    .filter((r) => r !== null)
    .filter((r) => o.settings.nudges[r.kind])
    .sort((a, b) => a.from.localeCompare(b.from) || a.job.madeAt - b.job.madeAt);
  const hour = Math.min(
    LAST_HOUR,
    Math.max(FIRST_HOUR, o.settings.hour ?? o.usualHour ?? SWEEPING_UP),
  );
  const series: Nudge[] = [];
  const latest = past.at(-1);
  let gap = RULES.gap * 2 ** o.ignored;
  let day = [
    o.today,
    addDays(o.lastVisit, RULES.afterVisit),
    latest ? addDays(latest.day, gap) : o.today,
  ].reduce((a, b) => (a > b ? a : b));
  while (series.length < RULES.most && daysBetween(o.lastVisit, day) < RULES.silence) {
    const nudge =
      atHour(day, hour) > o.now ? pick(reasons, [...past, ...series], series, day, hour) : null;
    if (nudge) {
      series.push(nudge);
      gap *= 2;
    }
    day = addDays(day, nudge ? gap : 1);
  }
  return series;
}

function pick(
  reasons: readonly Reason[],
  told: readonly Slip[],
  series: readonly Nudge[],
  day: Day,
  hour: number,
): Nudge | null {
  const ready = reasons.filter(({ kind, job, from }) => {
    if (from > day || series.some((n) => n.subject === job.id)) return false;
    const before = told.findLast((s) => s.kind === kind && s.subject === job.id);
    return !before || daysBetween(before.day, day) >= RULES.sameSubject;
  });
  // Something else than last time, if there is something else.
  const other = ready.filter((r) => r.kind !== told.at(-1)?.kind);
  let reason: Reason | undefined;
  let length: string | null = null;
  for (reason of [...other, ...ready]) {
    length = lengthOf(reason);
    if (length !== null) break;
  }
  if (!reason || length === null) return null;
  const { kind, job } = reason;
  const pool = LINES[kind];
  const line = ((told.findLast((s) => s.kind === kind)?.line ?? -1) + 1) % pool.length;
  const { title, body } = pool[line] ?? { title: '', body: '' };
  return {
    kind,
    subject: job.id,
    line,
    day,
    at: atHour(day, hour),
    title: fill(title, reason, length, day),
    body: fill(body, reason, length, day),
  };
}
