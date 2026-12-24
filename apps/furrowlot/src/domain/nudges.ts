import { addDays, atHour, dayOf, daysBetween, weekStart, weekdayOf } from './dates.ts';
import { overdueBeds } from './habits.ts';
import { lotCode, pickNet, unsentLots } from './lots.ts';
import type { Farm, Units } from './types.ts';
import { formatWeight } from './weight.ts';

export type NudgeKind = 'unsent' | 'bed' | 'week';
export const NUDGE_KINDS: readonly NudgeKind[] = ['unsent', 'bed', 'week'];

export interface NudgePrefs {
  readonly unsent: boolean;
  readonly bed: boolean;
  readonly week: boolean;
  /** Hour of the day, 6 to 20. */
  readonly hour: number;
}
/** A note that went out: enough to space the next one and to vary its wording. */
export interface Sent {
  readonly kind: NudgeKind;
  readonly line: number;
  readonly at: number;
}
export interface Planned extends Sent {
  readonly title: string;
  readonly body: string;
}
export interface NudgeLog {
  readonly planned: Planned | null;
  readonly history: readonly Sent[];
  /** Notes delivered in a row without the app being opened soon after. */
  readonly ignored: number;
}
export const EMPTY_LOG: NudgeLog = { planned: null, history: [], ignored: 0 };

export const FIRST_HOUR = 6;
export const LAST_HOUR = 20;
const HISTORY = 12;
const BASE_GAP_DAYS = 2;
/** Ignored notes double the wait, up to this many doublings (16 days). They never switch the notes off. */
const MAX_BACKOFF = 3;
const SILENT_AFTER_DAYS = 21;
const LOOK_AHEAD_DAYS = 14;
const STALE_AFTER_DAYS = 14;
const ANSWERED_WITHIN_MS = 48 * 3_600_000;

/**
 * Written by hand, in the voice of someone at the wash table with a clipboard: dry, exact, never cheering.
 * Each line names something that is in the log. Blanks in braces are filled from it.
 */
export const LINES: Readonly<Record<NudgeKind, readonly string[]>> = {
  unsent: [
    '{code} still has {left} with nowhere to go.',
    '{left} of {code} is sitting in the cooler. On paper, at least.',
    'Somebody took {code} or nobody did. {left} is unaccounted for.',
    '{code}: {left} still on the table. The compost heap counts too.',
    'The log says {left} of {code} never left the table.',
    '{left} of {code} wants a destination before you forget who had it.',
  ],
  bed: [
    '{bed} has gone {days} days unpicked. You usually come by {usual}.',
    'Nothing from {bed} in {days} days. Last time it gave {last}.',
    '{bed} has been quiet for {days} days. Either it is done or it is bolting.',
    'You pick {bed} {usual} or so. It has been {days} days.',
    '{days} days since {bed} saw a crate. Worth a walk past.',
    '{bed} last gave {last}. That was {days} days ago.',
  ],
  week: [
    'Last week: {total} over the table. {crop} carried it with {cropTotal}.',
    '{total} weighed last week, {cropTotal} of it {crop}.',
    'The week came to {total}. {crop} did the heavy lifting: {cropTotal}.',
    'Seven days, {total}. {crop} led at {cropTotal}.',
    'Last week added up to {total}. Most of that weight was {crop}.',
    '{total} last week. If it felt like more, blame the {crop}: {cropTotal}.',
  ],
};
const TITLES: Readonly<Record<NudgeKind, string>> = {
  unsent: '{code} is not all sent',
  bed: '{bed} is waiting',
  week: 'Last week at the table',
};

const fill = (text: string, blanks: Readonly<Record<string, string>>): string =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => blanks[key] ?? '');

/** The hour notes go out: whatever was saved, never in the quiet hours. */
export const clampHour = (hour: number): number =>
  Number.isFinite(hour)
    ? Math.min(LAST_HOUR, Math.max(FIRST_HOUR, Math.round(hour)))
    : FIRST_HOUR + 1;

interface Input {
  readonly farm: Farm;
  readonly prefs: NudgePrefs;
  readonly now: number;
  /** When the app was last opened. */
  readonly lastOpenAt: number;
  readonly log: NudgeLog;
  readonly units: Units;
}
interface Candidate {
  readonly kind: NudgeKind;
  readonly day: string;
  readonly blanks: Readonly<Record<string, string>>;
}

function nextLine(kind: NudgeKind, history: readonly Sent[]): number {
  const last = [...history].reverse().find((s) => s.kind === kind);
  return last ? (last.line + 1) % LINES[kind].length : 0;
}

function unsentOn(input: Input, first: string): Candidate | null {
  // Past two weeks a lot is history: whatever happened to it, a note would only nag.
  const lot = unsentLots(input.farm).find((l) => daysBetween(l.day, first) <= STALE_AFTER_DAYS);
  if (!lot) return null;
  const crop = input.farm.crops.find((c) => c.id === lot.cropId);
  if (!crop) return null;
  // The morning after the harvest at the earliest: the same evening is still packing time.
  const day = lot.day >= first ? addDays(lot.day, 1) : first;
  return {
    kind: 'unsent',
    day,
    blanks: {
      code: lotCode(crop.code, lot.day),
      left: formatWeight(lot.leftG, input.units.weight),
    },
  };
}

function bedOn(input: Input, first: string): Candidate | null {
  for (let i = 0; i <= LOOK_AHEAD_DAYS; i += 1) {
    const day = addDays(first, i);
    const late = overdueBeds(input.farm, day)[0];
    if (!late) continue;
    const bed = input.farm.beds.find((b) => b.id === late.bedId);
    if (!bed) return null;
    return {
      kind: 'bed',
      day,
      blanks: {
        bed: bed.name,
        days: String(late.days),
        usual: late.usual === 1 ? 'every day' : `every ${late.usual} days`,
        last: formatWeight(late.lastG, input.units.weight),
      },
    };
  }
  return null;
}

function weekOn(input: Input, first: string): Candidate | null {
  const day = addDays(first, (8 - weekdayOf(first)) % 7);
  const from = addDays(weekStart(day), -7);
  const crops = new Map<string, number>();
  for (const p of input.farm.picks) {
    if (p.day >= from && daysBetween(from, p.day) < 7)
      crops.set(p.cropId, (crops.get(p.cropId) ?? 0) + pickNet(p));
  }
  const lead = [...crops.entries()].sort((a, b) => b[1] - a[1])[0];
  const crop = lead && input.farm.crops.find((c) => c.id === lead[0]);
  if (!lead || !crop) return null;
  const total = [...crops.values()].reduce((sum, g) => sum + g, 0);
  const { weight } = input.units;
  return {
    kind: 'week',
    day,
    blanks: {
      total: formatWeight(total, weight),
      crop: crop.name,
      cropTotal: formatWeight(lead[1], weight),
    },
  };
}

/**
 * The one note to schedule, or null. It is always about something in the log as it stands, so it is planned
 * again after every change and whenever the app opens.
 */
export function planNudge(input: Input): Planned | null {
  const { prefs, now, lastOpenAt, log } = input;
  const hour = clampHour(prefs.hour);
  const today = dayOf(now);
  let first = atHour(today, hour) > now ? today : addDays(today, 1);
  const last = log.history.at(-1);
  if (last) {
    const spaced = addDays(dayOf(last.at), BASE_GAP_DAYS * 2 ** Math.min(MAX_BACKOFF, log.ignored));
    if (spaced > first) first = spaced;
  }
  const order: readonly (Candidate | null)[] = [
    prefs.unsent ? unsentOn(input, first) : null,
    prefs.bed ? bedOn(input, first) : null,
    prefs.week ? weekOn(input, first) : null,
  ];
  // The earliest wins; on the same day the order above decides.
  const pick = order.reduce<Candidate | null>(
    (best, c) => (c && (!best || c.day < best.day) ? c : best),
    null,
  );
  if (!pick) return null;
  const at = atHour(pick.day, hour);
  if (at > lastOpenAt + SILENT_AFTER_DAYS * 86_400_000) return null;
  const line = nextLine(pick.kind, log.history);
  return {
    kind: pick.kind,
    line,
    at,
    title: fill(TITLES[pick.kind], pick.blanks),
    body: fill(LINES[pick.kind][line]!, pick.blanks),
  };
}

/**
 * Brings the log up to date. A planned note whose time has passed was delivered and counts as ignored until the
 * app is opened soon after one. An opening days later takes one off the count. `held`: it fell due over the open app, was not shown and is forgotten.
 */
export function settleNudges(
  log: NudgeLog,
  now: number,
  { opened, held }: { opened: boolean; held: boolean },
): NudgeLog {
  let next = log;
  if (log.planned && log.planned.at <= now) {
    const { kind, line, at } = log.planned;
    next = held
      ? { ...log, planned: null }
      : {
          planned: null,
          history: [...log.history, { kind, line, at }].slice(-HISTORY),
          ignored: log.ignored + 1,
        };
  }
  const last = next.history.at(-1);
  if (opened && last && next.ignored > 0) {
    // Opened soon after a note: it worked. Opened later: not because of the note, but the grower is back, so the
    // wait eases one step instead of staying stuck at its longest.
    const answered = now - last.at <= ANSWERED_WITHIN_MS;
    next = { ...next, ignored: answered ? 0 : next.ignored - 1 };
  }
  return next;
}

/** Turning a note on in Settings is asking for notes: any back-off from earlier silence is forgotten. */
export const wakeNudges = (log: NudgeLog): NudgeLog => ({ ...log, ignored: 0 });
