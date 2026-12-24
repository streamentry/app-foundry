import { FIRST_HOUR, LAST_HOUR, type NudgeKind, type Settings } from '../settings.ts';
import { addDays, ago, dayOf, daysBetween, momentOf } from '../yard/day.ts';
import { HEAD_WORDS, many, PART_WORDS, stationOf, TROUBLE_WORDS, viewName } from '../yard/say.ts';
import { leftOf, SEASON_WORDS } from '../yard/season.ts';
import { SEASON_KINDS, type Day, type Yard } from '../yard/types.ts';
import { fill, LINES, type Values } from './lines.ts';
import type { Memory, Planned } from './memory.ts';

/** Days between two nudges that are not the owner's own date. Doubles with each one that goes unanswered. */
export const GAP_DAYS = 3;
/** This long after the last visit everything but the owner's own dates has stopped. */
export const SILENCE_DAYS = 21;
/** So many without an answer end them until nudge settings are touched. */
export const STREAK_END = 4;
/** A new station or view is left alone this long, a new problem for `GAP_DAYS`. */
const SETTLE_DAYS = 2;

/** `about` is the flag, station, view or season list that a tap on the nudge opens. */
export type Nudge = Planned & {
  readonly about: string;
  readonly title: string;
  readonly body: string;
};
type Subject = { readonly kind: NudgeKind; readonly about: string; readonly values: Values };
type Slot = Subject & { readonly day: Day };

export type PlanInput = {
  readonly yard: Yard;
  readonly now: number;
  readonly settings: Settings;
  readonly memory: Memory;
};

const old = (since: Day, day: Day, days: number): boolean => daysBetween(since, day) >= days;

/** Problems that are open on that day, the oldest first. */
function troubles(y: Yard, day: Day): readonly Subject[] {
  const heads = y.heads.map((h) => {
    const no = stationOf(y, h.station)?.no ?? '?';
    const head = h.head === null ? 'a head' : `the ${HEAD_WORDS[h.head]}`;
    return {
      about: h.id,
      trouble: h.trouble,
      thing: `${head} at station ${no}`,
      place: viewName(y, h.at.view),
    };
  });
  const parts = y.parts.map((p) => ({
    about: p.id,
    trouble: p.trouble,
    thing: p.name === '' ? `the ${PART_WORDS[p.part]}` : `${p.name} (${PART_WORDS[p.part]})`,
    place: p.at === null ? 'off the pictures' : viewName(y, p.at.view),
  }));
  return [...heads, ...parts]
    .flatMap(({ trouble, ...rest }) => (trouble === null ? [] : [{ ...rest, trouble }]))
    .filter(({ trouble }) => old(trouble.since, day, GAP_DAYS))
    .sort((a, b) => a.trouble.since.localeCompare(b.trouble.since))
    .map(({ about, trouble, thing, place }) => ({
      kind: 'trouble',
      about,
      values: { thing, place, trouble: TROUBLE_WORDS[trouble.what], ago: ago(trouble.since, day) },
    }));
}
function unwalked(y: Yard, day: Day): readonly Subject[] {
  const dark = y.stations.filter((s) => s.walkedOn === null && old(s.addedOn, day, SETTLE_DAYS));
  const count = many(dark.length, 'station');
  return dark.map((s) => ({ kind: 'unwalked', about: s.id, values: { no: String(s.no), count } }));
}
function bare(y: Yard, day: Day): readonly Subject[] {
  const used = new Set([...y.heads.map((h) => h.at.view), ...y.parts.map((p) => p.at?.view)]);
  return y.views
    .filter((v) => !used.has(v.id) && old(v.addedOn, day, SETTLE_DAYS))
    .map((v) => ({
      kind: 'bare',
      about: v.id,
      values: {
        sheet: v.picture === null ? 'sketch' : 'picture',
        view: v.name,
        ago: ago(v.addedOn, day),
      },
    }));
}

/** What could be said on a day, one of each kind in turn, so that two nudges in a row are about different things. */
function subjects({ yard, settings }: PlanInput, day: Day): readonly Subject[] {
  const { nudges } = settings;
  const pools = [
    nudges.trouble ? troubles(yard, day) : [],
    nudges.unwalked ? unwalked(yard, day) : [],
    nudges.bare ? bare(yard, day) : [],
  ];
  const longest = Math.max(...pools.map((p) => p.length));
  return Array.from({ length: longest }, (_, i) => pools.map((p) => p[i]))
    .flat()
    .filter((s) => s !== undefined);
}

const later = (a: Day, b: Day): Day => (a > b ? a : b);

function stateSlots(input: PlanInput, today: Day, taken: ReadonlySet<Day>): readonly Slot[] {
  const { memory, now } = input;
  if (memory.streak >= STREAK_END) return [];
  // A clock that was set back must not hold everything up for a year.
  const shown = memory.shownAt === null ? null : dayOf(Math.min(memory.shownAt, now));
  const slots: Slot[] = [];
  let gap = GAP_DAYS * 2 ** memory.streak;
  let day = addDays(today, GAP_DAYS);
  if (shown !== null) day = later(day, addDays(shown, gap));
  while (daysBetween(today, day) <= SILENCE_DAYS) {
    const all = subjects(input, day);
    const subject = all[slots.length % Math.max(1, all.length)];
    if (subject !== undefined && !taken.has(day)) slots.push({ ...subject, day });
    gap *= 2;
    day = addDays(day, gap);
  }
  return slots;
}

/** The dates the owner wrote down. They are kept however long the app stays closed, once each. */
function dateSlots({ yard, settings }: PlanInput, today: Day): readonly Slot[] {
  if (!settings.nudges.season) return [];
  const slots = SEASON_KINDS.flatMap((kind): Slot[] => {
    const { date } = yard.season[kind];
    const left = leftOf(yard, kind);
    if (date === null || date < today || left === 0) return [];
    const values = { task: SEASON_WORDS[kind], left: many(left, 'thing') };
    return [{ kind: 'season', about: kind, day: date, values }];
  });
  return slots.filter((s, i) => slots.findIndex((other) => other.day === s.day) === i);
}

/** Everything that may come if the app is not opened again, in order. Opening it throws the plan away and makes a new one. */
export function planNudges(input: PlanInput): readonly Nudge[] {
  const { now, settings, memory } = input;
  if (memory.answer !== 'yes') return [];
  const today = dayOf(now);
  const hour = Math.min(LAST_HOUR, Math.max(FIRST_HOUR, settings.hour));
  const lastDay = memory.shownAt === null ? null : dayOf(memory.shownAt);
  const dates = dateSlots(input, today);
  const slots = [...dates, ...stateSlots(input, today, new Set(dates.map((d) => d.day)))]
    .map((s) => ({ ...s, at: momentOf(s.day, hour) }))
    // A day that has had a nudge gets no second one, also when the hour was moved.
    .filter((s) => s.at > now && s.day !== lastDay)
    .sort((a, b) => a.at - b.at);

  const used: Partial<Record<NudgeKind, number>> = { ...memory.lines };
  return slots.map(({ kind, about, at, values }) => {
    const pool = LINES[kind];
    const line = ((used[kind] ?? -1) + 1) % pool.length;
    used[kind] = line;
    return { kind, about, at, line, ...fill(pool[line] ?? ['', ''], values) };
  });
}
