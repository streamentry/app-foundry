import { NUDGE_KINDS, type NudgeKind } from '../settings.ts';

/** What was planned, and what came of it. Kept apart from the yard and never part of a backup. */
export type Planned = { readonly kind: NudgeKind; readonly line: number; readonly at: number };
export type Memory = {
  /** The owner's answer to "Nudge me". Null: not asked, or not answered. */
  readonly answer: 'yes' | 'no' | null;
  /** When the last nudge came. */
  readonly shownAt: number | null;
  /** Nudges in a row that were not followed by opening the app. */
  readonly streak: number;
  /** The last line used of each kind. */
  readonly lines: Readonly<Partial<Record<NudgeKind, number>>>;
  readonly planned: readonly Planned[];
};
export const EMPTY_MEMORY: Memory = {
  answer: null,
  shownAt: null,
  streak: 0,
  lines: {},
  planned: [],
};

/** Opening the app this soon after a nudge counts as an answer to it. */
const ANSWER_MS = 86_400_000;

/** The app was opened: planned nudges whose time has passed were shown. Those still ahead are planned anew. */
export function arrive(memory: Memory, now: number): Memory {
  const shown = memory.planned.filter((n) => n.at <= now).sort((a, b) => a.at - b.at);
  const last = shown.at(-1);
  if (last === undefined) return memory.planned.length === 0 ? memory : { ...memory, planned: [] };
  const answered = now - last.at <= ANSWER_MS;
  return {
    ...memory,
    shownAt: last.at,
    streak: answered ? 0 : memory.streak + shown.length,
    lines: shown.reduce((all, n) => ({ ...all, [n.kind]: n.line }), memory.lines),
    planned: [],
  };
}
/** Somebody who changes nudge settings is listening again. */
export const touchSettings = (memory: Memory): Memory => ({ ...memory, streak: 0 });

const isCount = (n: unknown): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
const isKind = (k: unknown): k is NudgeKind => (NUDGE_KINDS as readonly unknown[]).includes(k);
const isObject = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isPlanned = (p: unknown): p is Planned =>
  isObject(p) && isKind(p.kind) && isCount(p.line) && isCount(p.at);

function parse(text: string): Memory | null {
  const v: unknown = JSON.parse(text);
  if (!isObject(v)) return null;
  const { answer, shownAt, streak, lines, planned } = v;
  if (answer !== 'yes' && answer !== 'no' && answer !== null) return null;
  if (!(shownAt === null || isCount(shownAt)) || !isCount(streak)) return null;
  if (!isObject(lines) || !Object.entries(lines).every(([k, n]) => isKind(k) && isCount(n)))
    return null;
  if (!Array.isArray(planned) || !planned.every(isPlanned)) return null;
  return { answer, shownAt, streak, lines, planned };
}

/** Unreadable memory starts over as if a nudge had just been shown, so that a fault never leads to a burst. */
export function readMemory(text: string | null, now: number): Memory {
  if (text === null) return EMPTY_MEMORY;
  try {
    return parse(text) ?? { ...EMPTY_MEMORY, shownAt: now };
  } catch {
    return { ...EMPTY_MEMORY, shownAt: now };
  }
}
