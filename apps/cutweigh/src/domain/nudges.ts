import { underBreakEven } from './costs.ts';
import { addDays, atHour, daysBetween, type Day } from './days.ts';
import { figures } from './figures.ts';
import { itemKey } from './items.ts';
import { LINES } from './nudgeLines.ts';
import { newestFirst } from './order.ts';
import { HOURS, type Settings } from './settings.ts';
import { withUnit, writeMoney } from './typed.ts';
import type { Test } from './types.ts';

/** In order of weight: work left lying comes before a price, and a price before an old number. */
export const NUDGE_KINDS = ['open', 'under', 'stale'] as const;
export type NudgeKind = (typeof NUDGE_KINDS)[number];

/** A nudge that was shown. What became of it is settled at the next visit. */
export type Shown = {
  readonly kind: NudgeKind;
  /** Id of the test it is about. */
  readonly subject: string;
  readonly line: number;
  readonly day: Day;
  readonly at: number;
  readonly fate: 'open' | 'answered' | 'ignored';
};
export type Nudge = Omit<Shown, 'fate'> & { readonly title: string; readonly body: string };

/** All in days. */
export const RULES = {
  gap: 3,
  gapWhenIgnored: 14,
  afterVisit: 1,
  /** So long without a visit, and there are none at all. */
  silence: 28,
  sameSubject: 30,
} as const;
/** Until there is a habit to go by: after the shop has closed. */
const USUAL = 18;
const LONGEST_NAME = 30;

type Words = Readonly<Record<string, string>>;
type Reason = {
  readonly kind: NudgeKind;
  readonly subject: string;
  /** First day it is worth saying. */
  readonly from: Day;
  readonly words: (on: Day) => Words;
};

function brief(name: string): string {
  const letters = [...name.trim().replace(/\s+/g, ' ')];
  if (letters.length <= LONGEST_NAME) return letters.join('');
  return `${letters
    .slice(0, LONGEST_NAME - 1)
    .join('')
    .trimEnd()}…`;
}

/** What is worth saying about the newest test of an item. A test that is running makes the older ones history. */
function reasonsFor(test: Test, { method, staleWeeks }: Settings): Reason[] {
  if (test.status === 'open') return [];
  const item = brief(test.item);
  const each = (minor: number): string => `${writeMoney(minor, test.money)}/${test.unit}`;
  const stale: Reason = {
    kind: 'stale',
    subject: test.id,
    from: addDays(test.date, staleWeeks * 7),
    words: (on) => ({ item, weeks: String(Math.floor(daysBetween(test.date, on) / 7)) }),
  };
  const [worst] = underBreakEven(test, method);
  // With more out than in, a weight is wrong, and so is every cost made from it.
  if (!worst || figures(test).over) return [stale];
  const { line, breakEven } = worst;
  const words = {
    item,
    cut: brief(line.name),
    price: each(line.price ?? 0),
    needs: each(breakEven),
  };
  return [
    { kind: 'under', subject: test.id, from: addDays(test.touchedOn, 1), words: () => words },
    stale,
  ];
}

function reasons(tests: readonly Test[], settings: Settings): Reason[] {
  const newest = new Map<string, Test>();
  for (const t of newestFirst(tests))
    if (!newest.has(itemKey(t.item))) newest.set(itemKey(t.item), t);
  const open = tests.flatMap((t): Reason[] => {
    const { left } = figures(t);
    if (t.status !== 'open' || left <= 0) return [];
    const words = { item: brief(t.item), left: withUnit(left, t.unit) };
    return [{ kind: 'open', subject: t.id, from: addDays(t.touchedOn, 1), words: () => words }];
  });
  return [...open, ...[...newest.values()].flatMap((t) => reasonsFor(t, settings))]
    .filter((r) => settings.nudges[r.kind])
    .sort(
      (a, b) =>
        NUDGE_KINDS.indexOf(a.kind) - NUDGE_KINDS.indexOf(b.kind) ||
        (a.from === b.from ? (a.subject < b.subject ? -1 : 1) : a.from < b.from ? -1 : 1),
    );
}

const fill = (text: string, words: Words): string =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => words[key] ?? '');

export type NudgeInput = {
  readonly tests: readonly Test[];
  readonly today: Day;
  readonly now: number;
  readonly lastVisit: Day;
  readonly usualHour: number | null;
  readonly settings: Settings;
  /** Oldest first. */
  readonly history: readonly Shown[];
  /** The owner said yes, and so does the phone. */
  readonly allowed: boolean;
};

/** The first day the rules leave free. */
function firstDay({ today, lastVisit }: NudgeInput, history: readonly Shown[]): Day {
  const lastTwo = history.slice(-2);
  const tired = lastTwo.length === 2 && lastTwo.every((s) => s.fate === 'ignored');
  const last = history.at(-1);
  const days = [today, addDays(lastVisit, RULES.afterVisit)];
  if (last) days.push(addDays(last.day, tired ? RULES.gapWhenIgnored : RULES.gap));
  return days.reduce((a, b) => (a > b ? a : b));
}

/**
 * The one nudge that should be waiting, or none. It is worked out again after every change, so one that is no longer true
 * is taken away before anybody sees it.
 */
export function planNudge(input: NudgeInput): Nudge | null {
  if (!input.allowed) return null;
  const { today, now, lastVisit, settings } = input;
  // After the clock was set back, days that have not come yet say nothing.
  const history = input.history.filter((s) => s.day <= today);
  const found = reasons(input.tests, settings);
  if (found.length === 0) return null;
  const wish = settings.nudgeHour ?? input.usualHour ?? USUAL;
  const hour = Math.min(HOURS.last, Math.max(HOURS.first, wish));
  const lastKind = history.at(-1)?.kind;
  for (
    let day = firstDay(input, history);
    daysBetween(lastVisit, day) < RULES.silence;
    day = addDays(day, 1)
  ) {
    const at = atHour(day, hour);
    if (at <= now) continue;
    const rested = (r: Reason): boolean => {
      const before = history.findLast((s) => s.subject === r.subject);
      return !before || daysBetween(before.day, day) >= RULES.sameSubject;
    };
    const ready = found.filter((r) => r.from <= day && rested(r));
    const chosen = ready.find((r) => r.kind !== lastKind) ?? ready[0];
    if (chosen) return write(chosen, day, at, history);
  }
  return null;
}

function write(
  { kind, subject, words }: Reason,
  day: Day,
  at: number,
  history: readonly Shown[],
): Nudge | null {
  const pool = LINES[kind];
  const last = history.findLast((s) => s.kind === kind);
  // In turn, so that all are heard before one comes back.
  const line = last ? (last.line + 1) % pool.length : 0;
  const text = pool[line];
  if (!text) return null;
  const filled = words(day);
  return {
    kind,
    subject,
    line,
    day,
    at,
    title: fill(text.title, filled),
    body: fill(text.body, filled),
  };
}
