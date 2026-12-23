import { CLOCK_DRIFT_MS, dueAt } from './board.ts';
import { dateKey, MS_PER_MINUTE } from './dates.ts';
import { isOut, type Reading } from './readings.ts';
import { DAY_MINUTES, type ReminderSettings } from './reminderSettings.ts';
import { drift } from './trend.ts';
import { hasLimits, type HoldUnit } from './units.ts';

/**
 * Decides every notification except the 30-minute recheck. Pure: the same records, clock, settings and history always
 * give the same plan, and the caller replaces the whole schedule each time a reading is saved or the app opens. That
 * is how a reminder that stopped being true disappears.
 */
export const NUDGE_TRIGGERS = ['recheck', 'drift', 'week', 'quiet'] as const;
export type NudgeTrigger = (typeof NUDGE_TRIGGERS)[number];
/** Handwritten lines per trigger (`nudge.<trigger>.1` to `.6` in the dictionary). */
export const NUDGE_LINES = 6;

export interface CheckReminder { readonly kind: 'check'; readonly fireAt: number; readonly unitIds: readonly string[] }
export interface Nudge {
  readonly kind: 'nudge';
  readonly fireAt: number;
  readonly trigger: NudgeTrigger;
  /** 1 to NUDGE_LINES. */
  readonly line: number;
  readonly unitId: string | null;
  /** Temperature to quote, and how far a unit has crept, in stored tenths of °C. */
  readonly tenths: number | null;
  readonly moved: number | null;
  readonly readings: number;
  readonly out: number;
}
export type SentNudge = Pick<Nudge, 'fireAt' | 'trigger' | 'line'>;

export interface PlanInput {
  readonly units: readonly HoldUnit[];
  readonly latest: ReadonlyMap<string, Reading>;
  /** Readings of at least the last 14 days, newest first. */
  readonly recent: readonly Reading[];
  readonly settings: ReminderSettings;
  readonly history: readonly SentNudge[];
  readonly now: number;
}

const DAY_MS = DAY_MINUTES * MS_PER_MINUTE;
/** Checks that fall due within this long of each other share one notification. */
const CLUSTER_MS = 30 * MS_PER_MINUTE;
const OPENINGS_AHEAD = 3;
const MAX_CHECKS = 12;

const minuteOfDay = (ms: number): number => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); };

/** That minute on the local date `days` after the date of `ms`. Built from calendar parts, so clock changes do not shift it. */
function atMinute(ms: number, minute: number, days = 0): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, Math.floor(minute / 60), minute % 60).getTime();
}

/** Kitchen hours may cross midnight (17:00 to 02:00); equal times mean open all day. */
export function isOpenAt(minute: number, { openFrom, openTo }: Pick<ReminderSettings, 'openFrom' | 'openTo'>): boolean {
  if (openFrom === openTo) return true;
  return openFrom < openTo ? minute >= openFrom && minute < openTo : minute >= openFrom || minute < openTo;
}

const nextOpening = (after: number, openFrom: number): number => {
  const today = atMinute(after, openFrom);
  return today > after ? today : atMinute(after, openFrom, 1);
};

/**
 * One notification per group of checks. A check that falls due while the kitchen is closed waits for opening time. If
 * nobody logs anything, opening-time reminders continue for three days and then stop.
 */
export function planChecks({ units, latest, settings, now }: Pick<PlanInput, 'units' | 'latest' | 'settings' | 'now'>): CheckReminder[] {
  const due = units.filter(hasLimits).map((unit) => {
    const last = latest.get(unit.id);
    return { id: unit.id, at: last && last.takenAt <= now + CLOCK_DRIFT_MS ? dueAt(unit, last) : now };
  });
  if (!settings.checks || latest.size === 0) return [];
  const firstOpening = nextOpening(now, settings.openFrom);
  const moments = [
    ...due.map(({ at }) => (at > now && isOpenAt(minuteOfDay(at), settings) ? at : nextOpening(Math.max(at, now), settings.openFrom))),
    ...Array.from({ length: OPENINGS_AHEAD }, (_, i) => atMinute(firstOpening, settings.openFrom, i)),
  ];
  // Each reminder names everything due by then, not only the check that set its time.
  const slots = moments.map((at) => ({ at, ids: due.filter((d) => d.at <= at).map((d) => d.id) })).filter((s) => s.ids.length > 0);
  const grouped: { at: number; ids: string[] }[] = [];
  for (const slot of slots.sort((a, b) => a.at - b.at)) {
    const open = grouped[grouped.length - 1];
    if (open && slot.at - open.at <= CLUSTER_MS) open.ids = [...new Set([...open.ids, ...slot.ids])];
    else grouped.push({ at: slot.at, ids: [...slot.ids] });
  }
  return grouped.slice(0, MAX_CHECKS).map((g) => ({ kind: 'check', fireAt: g.at, unitIds: g.ids }));
}

/** Follow-ups never fire before 08:00 or after 21:00, whatever the kitchen hours are. */
const QUIET_BEFORE = 480;
const QUIET_AFTER = 1260;
const MIN_LEAD_MS = 12 * 60 * MS_PER_MINUTE;
const MIN_GAP_DAYS = 2;
/** Extra days between follow-ups for each one that no reading followed. After three in a row they stop. */
const MAX_IGNORED = 3;
/** Days after the last reading at which a quiet log is mentioned. */
const QUIET_DAYS = [3, 6, 12] as const;
const WEEK_DAYS = 7;
const WEEK_MIN_DAYS = 5;

/** Middle of the times readings are usually taken; 10:00 until there are any. */
export function usualMinute(recent: readonly Reading[]): number {
  const minutes = recent.slice(0, 40).map((r) => minuteOfDay(r.takenAt)).sort((a, b) => a - b);
  return minutes[Math.floor(minutes.length / 2)] ?? 600;
}

/** The nearest time of day at which a follow-up may fire. */
export const clampFollowUp = (minute: number): number => Math.min(QUIET_AFTER, Math.max(QUIET_BEFORE, minute));

/** When follow-ups fire: the chosen time, or the usual time of the readings. Settings shows the same value. */
export const followUpMinute = ({ settings, recent }: Pick<PlanInput, 'settings' | 'recent'>): number => clampFollowUp(settings.followUpAt ?? usualMinute(recent));

/** First occurrence of the follow-up time at or after `earliest`. */
const slotFrom = (earliest: number, minute: number): number => {
  const same = atMinute(earliest, minute);
  return same >= earliest ? same : atMinute(earliest, minute, 1);
};

function nextLine(trigger: NudgeTrigger, history: readonly SentNudge[]): number {
  const last = history.filter((h) => h.trigger === trigger).at(-1);
  return last ? (last.line % NUDGE_LINES) + 1 : 1;
}

type Candidate = Omit<Nudge, 'kind' | 'fireAt' | 'line'>;
const NOTHING = { unitId: null, tenths: null, moved: null, readings: 0, out: 0 } as const;

function openRecheck({ units, latest }: PlanInput): Candidate | null {
  const unit = units.find((u) => { const last = latest.get(u.id); return last !== undefined && isOut(last.status); });
  const last = unit && latest.get(unit.id);
  return unit && last ? { ...NOTHING, trigger: 'recheck', unitId: unit.id, tenths: last.tenths } : null;
}

function creeping({ units, recent }: PlanInput): Candidate | null {
  for (const unit of units) {
    const own = recent.filter((r) => r.unitId === unit.id);
    const moved = drift(unit, own);
    if (moved !== null && own[0]) return { ...NOTHING, trigger: 'drift', unitId: unit.id, tenths: own[0].tenths, moved };
  }
  return null;
}

function weekLogged({ recent, history, now }: PlanInput): Candidate | null {
  const week = recent.filter((r) => r.takenAt > now - WEEK_DAYS * DAY_MS);
  const days = new Set(week.map((r) => dateKey(new Date(r.takenAt)))).size;
  const lastWeekly = history.filter((h) => h.trigger === 'week').at(-1);
  if (days < WEEK_MIN_DAYS || (lastWeekly && now - lastWeekly.fireAt < (WEEK_DAYS - 1) * DAY_MS)) return null;
  return { ...NOTHING, trigger: 'week', readings: week.length, out: week.filter((r) => isOut(r.status)).length };
}

/**
 * Return nudges: at most one a day, at least two days apart, further apart when they are ignored, none after three
 * ignored in a row. The first is the most useful true thing (open recheck, then drift, then the week); the rest
 * cover a log that goes quiet and are replaced by the next saved reading.
 */
export function planNudges(input: PlanInput): Nudge[] {
  const { settings, now, recent, units } = input;
  const newest = recent[0];
  if (!newest || (!settings.followUps && !settings.weekly)) return [];
  const sent = input.history.filter((h) => h.fireAt <= now).sort((a, b) => a.fireAt - b.fireAt);
  const ignored = sent.filter((h) => h.fireAt > newest.takenAt).length;
  if (ignored >= MAX_IGNORED) return [];
  const known = { ...input, history: sent };
  const minute = followUpMinute(input);
  const gap = (MIN_GAP_DAYS + ignored) * DAY_MS;
  const lastSent = sent.at(-1);
  const planned: Nudge[] = [];
  const add = (candidate: Candidate | null, wanted: number): void => {
    if (!candidate || ignored + planned.length >= MAX_IGNORED) return;
    const previous = planned.at(-1)?.fireAt ?? lastSent?.fireAt;
    const earliest = Math.max(now + MIN_LEAD_MS, wanted, previous === undefined ? 0 : atMinute(previous, 0, Math.round(gap / DAY_MS)));
    planned.push({ ...candidate, kind: 'nudge', fireAt: slotFrom(earliest, minute), line: nextLine(candidate.trigger, [...sent, ...planned]) });
  };
  add((settings.followUps ? openRecheck(known) ?? creeping(known) : null) ?? (settings.weekly ? weekLogged(known) : null), now);
  const unit = units.find((u) => u.id === newest.unitId);
  if (settings.followUps && unit) {
    for (const days of QUIET_DAYS) add({ ...NOTHING, trigger: 'quiet', unitId: unit.id, tenths: newest.tenths }, atMinute(newest.takenAt, 0, days));
  }
  return planned;
}

const HISTORY_KEPT = 30;

/** History to store after planning: what has fired, plus the new plan (which counts as sent once its time passes). */
export function mergeHistory(history: readonly SentNudge[], planned: readonly Nudge[], now: number): SentNudge[] {
  const fired = history.filter((h) => h.fireAt <= now);
  return [...fired, ...planned.map(({ fireAt, trigger, line }) => ({ fireAt, trigger, line }))].slice(-HISTORY_KEPT);
}

export function parseHistory(json: string | null): SentNudge[] {
  if (!json) return [];
  try {
    const raw: unknown = JSON.parse(json);
    if (!Array.isArray(raw)) return [];
    return raw.filter((v): v is SentNudge => {
      if (typeof v !== 'object' || v === null) return false;
      const r = v as Record<string, unknown>;
      return typeof r.fireAt === 'number' && NUDGE_TRIGGERS.includes(r.trigger as NudgeTrigger)
        && typeof r.line === 'number' && r.line >= 1 && r.line <= NUDGE_LINES;
    });
  } catch {
    return [];
  }
}
