import { addDays, atHour, daysBetween, type Day } from './days.ts';
import { LINES } from './nudgeLines.ts';
import { FIRST_HOUR, LAST_HOUR, type Settings } from './settings.ts';
import { formatSkeins, heldOnLot, isOpen, shoppingList, type ShoppingLine } from './stash.ts';
import type { Stash, Tenths } from './types.ts';

export const NUDGE_KINDS = ['short', 'held', 'oddment'] as const;
export type NudgeKind = (typeof NUDGE_KINDS)[number];

/** A nudge that has been shown. `fate` is settled at the next visit to the app. */
export type Shown = {
  readonly kind: NudgeKind;
  readonly subject: string;
  readonly line: number;
  readonly at: number;
  readonly day: Day;
  readonly fate: 'open' | 'answered' | 'ignored';
};
export type Nudge = Omit<Shown, 'fate'> & { readonly title: string; readonly body: string };

export const RULES = {
  /** Days between two nudges, and after two in a row that were ignored. */
  gap: 3,
  gapWhenIgnored: 14,
  /** Somebody who was just here needs no nudge. */
  afterVisit: 2,
  /** After four weeks without a visit there are none at all. */
  silence: 28,
  sameSubject: 60,
  shortFor: 7,
  untouchedFor: 30,
} as const;

/** With no habit to go by yet. */
const EVENING = 19;
const LONGEST_NAME = 40;

type Candidate = {
  readonly kind: NudgeKind;
  readonly subject: string;
  /** First day it is worth saying. */
  readonly from: Day;
  readonly words: Readonly<Record<string, string>>;
};

export const skeinWords = (t: Tenths): string => {
  if (t === 10) return '1 skein';
  return t < 10 ? `${formatSkeins(t)} of a skein` : `${formatSkeins(t)} skeins`;
};
const whole = (n: number): string => skeinWords(n * 10);
const brief = (name: string): string => {
  const letters = [...name.trim()];
  return letters.length <= LONGEST_NAME
    ? letters.join('')
    : `${letters
        .slice(0, LONGEST_NAME - 1)
        .join('')
        .trimEnd()}…`;
};
const lotWords = (dyeLot: string): string =>
  dyeLot.trim() === '' ? 'an unlabeled lot' : `lot ${brief(dyeLot)}`;

function ask(line: ShoppingLine, oneLot: boolean): string {
  if (line.matchDyeLot !== null && line.buySameLot !== null)
    return `${whole(line.buySameLot)} of ${lotWords(line.matchDyeLot)}`;
  return oneLot && line.buyNewLot > 1
    ? `${whole(line.buyNewLot)} from one lot`
    : whole(line.buyNewLot);
}

/** Everything that is true of the stash and worth saying, longest untouched first within a kind. */
function candidates(stash: Stash): Candidate[] {
  const yarns = new Map(stash.yarns.map((y) => [y.id, brief(y.name)]));
  const projects = new Map(stash.projects.map((p) => [p.id, p]));
  const needs = new Map(stash.needs.map((n) => [n.id, n]));
  const lots = new Map(stash.lots.map((l) => [l.id, l]));
  const found: Candidate[] = [];

  for (const line of shoppingList(stash)) {
    const project = projects.get(line.projectId);
    if (!project) continue;
    found.push({
      kind: 'short',
      subject: line.needId,
      from: addDays(project.touchedOn, RULES.shortFor),
      words: {
        project: brief(project.name),
        yarn: yarns.get(line.yarnId) ?? '',
        ask: ask(line, needs.get(line.needId)?.oneLot ?? false),
      },
    });
  }

  for (const project of stash.projects.filter(isOpen)) {
    const perYarn = new Map<string, Tenths>();
    for (const h of stash.holds) {
      const n = needs.get(h.needId);
      if (n?.projectId === project.id)
        perYarn.set(n.yarnId, (perYarn.get(n.yarnId) ?? 0) + h.amount);
    }
    const most = [...perYarn].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
    if (!most) continue;
    found.push({
      kind: 'held',
      subject: project.id,
      from: addDays(project.touchedOn, RULES.untouchedFor),
      words: {
        project: brief(project.name),
        yarn: yarns.get(most[0]) ?? '',
        amount: skeinWords(most[1]),
      },
    });
  }

  for (const lot of lots.values()) {
    if (lot.onHand === 0 || lot.onHand >= 10 || heldOnLot(stash, lot.id) > 0) continue;
    found.push({
      kind: 'oddment',
      subject: lot.id,
      from: '0000-01-01',
      words: {
        yarn: yarns.get(lot.yarnId) ?? '',
        amount: skeinWords(lot.onHand),
        lot: lotWords(lot.dyeLot),
      },
    });
  }
  return found.sort((a, b) =>
    a.from < b.from ? -1 : a.from > b.from ? 1 : a.subject < b.subject ? -1 : 1,
  );
}

const fill = (text: string, words: Readonly<Record<string, string>>): string => {
  const filled = text.replace(/\{(\w+)\}/g, (_, key: string) => words[key] ?? '');
  return filled.charAt(0).toLocaleUpperCase() + filled.slice(1);
};

/** The next line of a kind, so that the whole pool is heard before any line comes back. */
function nextLine(kind: NudgeKind, history: readonly Shown[]): number {
  const last = history.findLast((s) => s.kind === kind);
  return last ? (last.line + 1) % LINES[kind].length : 0;
}

export type NudgeInput = {
  readonly stash: Stash;
  readonly today: Day;
  readonly now: number;
  /** The last day the app was open. */
  readonly lastVisit: Day;
  readonly usualHour: number | null;
  readonly settings: Settings;
  /** Oldest first. */
  readonly history: readonly Shown[];
  /** The owner said yes and the phone agrees. */
  readonly allowed: boolean;
};

/**
 * The one nudge to have waiting, or none. Called again after every change, so a nudge that stopped being true is gone
 * before it can be shown.
 */
export function planNudge(input: NudgeInput): Nudge | null {
  const { stash, today, now, lastVisit, settings } = input;
  // Days that have not come yet are left over from a clock that was set back.
  const history = input.history.filter((s) => s.day <= today);
  if (!input.allowed) return null;
  const last = history.at(-1);
  const ignored = history.slice(-2);
  const tired = ignored.length === 2 && ignored.every((s) => s.fate === 'ignored');
  const gap = tired ? RULES.gapWhenIgnored : RULES.gap;
  const hour = Math.min(
    LAST_HOUR,
    Math.max(FIRST_HOUR, settings.nudgeHour ?? input.usualHour ?? EVENING),
  );
  const open = candidates(stash).filter((c) => settings.nudges[c.kind]);

  const start = [today, addDays(lastVisit, RULES.afterVisit), last ? addDays(last.day, gap) : today]
    .sort()
    .at(-1) as Day;
  for (let day = start; daysBetween(lastVisit, day) < RULES.silence; day = addDays(day, 1)) {
    const at = atHour(day, hour);
    if (at <= now) continue;
    const ready = open.filter((c) => {
      if (c.from > day) return false;
      const before = history.findLast((s) => s.kind === c.kind && s.subject === c.subject);
      return !before || daysBetween(before.day, day) >= RULES.sameSubject;
    });
    // A different kind from last time, when there is one.
    const chosen =
      NUDGE_KINDS.flatMap((kind) =>
        ready.filter((c) => c.kind === kind && kind !== last?.kind),
      )[0] ?? ready[0];
    if (!chosen) continue;
    const line = nextLine(chosen.kind, history);
    const words = LINES[chosen.kind][line];
    if (!words) return null;
    return {
      kind: chosen.kind,
      subject: chosen.subject,
      line,
      day,
      at,
      title: fill(words.title, chosen.words),
      body: fill(words.body, chosen.words),
    };
  }
  return null;
}
