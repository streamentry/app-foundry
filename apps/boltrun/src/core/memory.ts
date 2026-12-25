import { dayOf, isDay, type Day } from './days.ts';
import { KINDS, type Nudge, type Slip } from './nudge.ts';

/** What the nudges have to know from one visit to the next. Not part of a backup. */
export type Memory = {
  /** Null until the owner has been asked. */
  readonly answer: 'yes' | 'no' | null;
  /** Handed to the phone, in order of time. */
  readonly waiting: readonly Slip[];
  readonly history: readonly Slip[];
  /** Shown since the last visit, and not yet known to be ignored or not. */
  readonly open: number;
  readonly ignored: number;
  readonly lastVisit: Day | null;
  /** The hour of the first visit on each of the last days. */
  readonly hours: readonly number[];
};
export const FRESH: Memory = Object.freeze({
  answer: null,
  waiting: Object.freeze([]),
  history: Object.freeze([]),
  open: 0,
  ignored: 0,
  lastVisit: null,
  hours: Object.freeze([]),
});
const KEPT = 60;
const KEPT_HOURS = 11;
/** A visit this soon after a nudge is taken as an answer to it. */
const ANSWER = 36 * 3_600_000;

const slip = ({ kind, subject, line, day, at }: Slip): Slip => ({ kind, subject, line, day, at });

/** The very same memory comes back when there is nothing new to write down. */
export function waitFor(memory: Memory, series: readonly Nudge[]): Memory {
  const waiting = series.map(slip);
  return JSON.stringify(waiting) === JSON.stringify(memory.waiting)
    ? memory
    : { ...memory, waiting };
}

/** Everything whose hour has come has been shown. */
export function settle(memory: Memory, now: number): Memory {
  const shown = memory.waiting.filter((s) => s.at <= now);
  if (shown.length === 0) return memory;
  return {
    ...memory,
    waiting: memory.waiting.filter((s) => s.at > now),
    history: [...memory.history, ...shown].slice(-KEPT),
    open: memory.open + shown.length,
  };
}

export function visit(memory: Memory, now: number): Memory {
  const m = settle(memory, now);
  const answered = now - (m.history.at(-1)?.at ?? 0) <= ANSWER;
  const judged = m.open === 0 ? m : { ...m, open: 0, ignored: answered ? 0 : m.ignored + m.open };
  const today = dayOf(now);
  if (judged.lastVisit === today) return judged;
  const hours = [...judged.hours, new Date(now).getHours()].slice(-KEPT_HOURS);
  return { ...judged, lastVisit: today, hours };
}

/** The middle of the recent hours, once there are three of them. */
export const usualHour = (hours: readonly number[]): number | null =>
  hours.length < 3 ? null : (hours.toSorted((a, b) => a - b)[hours.length >> 1] ?? null);

function readSlip(v: unknown): Slip | null {
  const s = (v ?? {}) as Partial<Record<keyof Slip, unknown>>;
  const kind = KINDS.find((k) => k === s.kind);
  const numbers = Number.isSafeInteger(s.line) && Number.isSafeInteger(s.at) && Number(s.line) >= 0;
  if (!kind || typeof s.subject !== 'string' || !isDay(s.day) || !numbers) return null;
  return { kind, subject: s.subject, line: Number(s.line), day: s.day, at: Number(s.at) };
}
const slips = (v: unknown): Slip[] =>
  Array.isArray(v) ? v.map(readSlip).filter((s) => s !== null) : [];
const count = (v: unknown): number => (Number.isSafeInteger(v) && Number(v) > 0 ? Number(v) : 0);

/** Forgiving, unlike the check of jobs: the worst that can come of it is a line heard twice, or being asked again. */
export function readMemory(text: string | null): Memory {
  let v: unknown = null;
  try {
    v = JSON.parse(text || 'null');
  } catch {
    return FRESH;
  }
  if (typeof v !== 'object' || v === null) return FRESH;
  const m = v as Partial<Record<keyof Memory, unknown>>;
  return {
    answer: m.answer === 'yes' || m.answer === 'no' ? m.answer : null,
    waiting: slips(m.waiting),
    history: slips(m.history),
    open: count(m.open),
    ignored: count(m.ignored),
    lastVisit: isDay(m.lastVisit) ? m.lastVisit : null,
    hours: Array.isArray(m.hours)
      ? m.hours.filter((h) => Number.isInteger(h) && h >= 0 && h < 24)
      : [],
  };
}
