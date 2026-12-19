/**
 * Native review request policy for the Tini apps (AGENTS.md, "Required review feature for
 * returning users"): ask after three completed tasks on three distinct local days, at most once
 * per app version and once per 120 days, and a new attempt needs a completion after both limits.
 * Only counts, days, the last completion time and the last attempt are stored. Pure and immutable.
 */
export const REVIEW_GAP_MS = 120 * 86_400_000;
export const MIN_COMPLETIONS = 3;
export const MIN_DAYS = 3;

export type ReviewState = Readonly<{
  /** Completed tasks since install. */
  completions: number;
  /** Distinct local days (YYYY-MM-DD) with a completed task, newest last, at most MIN_DAYS kept. */
  days: readonly string[];
  lastCompletionAt: number | null;
  attemptAt: number | null;
  attemptVersion: string | null;
}>;

export const EMPTY_REVIEW_STATE: ReviewState = Object.freeze({
  completions: 0,
  days: Object.freeze([]),
  lastCompletionAt: null,
  attemptAt: null,
  attemptVersion: null,
});

const pad = (n: number) => String(n).padStart(2, '0');

/** The device's local calendar day for a timestamp. */
export function localDay(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** State after one more completed task at `now`. */
export function recordCompletion(state: ReviewState, now: number): ReviewState {
  const day = localDay(now);
  const days = state.days.includes(day) ? state.days : [...state.days, day].slice(-MIN_DAYS);
  return {
    ...state,
    completions: Math.min(state.completions + 1, Number.MAX_SAFE_INTEGER),
    days,
    lastCompletionAt: now,
  };
}

/** True when the platform review sheet may be requested for `version` at `now`. */
export function reviewDue(state: ReviewState, version: string, now: number): boolean {
  if (state.completions < MIN_COMPLETIONS || state.days.length < MIN_DAYS) return false;
  if (state.attemptAt === null) return true;
  if (state.attemptVersion === version || now - state.attemptAt < REVIEW_GAP_MS) return false;
  return (
    state.lastCompletionAt !== null && state.lastCompletionAt > state.attemptAt + REVIEW_GAP_MS
  );
}

/** State that records an attempt; save it before calling the platform API, never after. */
export function reserveAttempt(state: ReviewState, version: string, now: number): ReviewState {
  return { ...state, attemptAt: now, attemptVersion: version };
}

/**
 * Fresh state for unreadable stored data. It counts as an attempt made now, so a corrupt or
 * downgraded record can never lead to an early second request.
 */
export function recoverReviewState(version: string, now: number): ReviewState {
  return { ...EMPTY_REVIEW_STATE, attemptAt: now, attemptVersion: version };
}

const isTime = (v: unknown): v is number | null =>
  v === null || (typeof v === 'number' && Number.isFinite(v) && v >= 0);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Parses stored JSON; returns null for anything malformed (then use recoverReviewState). */
export function parseReviewState(raw: string): ReviewState | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (
    !Number.isSafeInteger(v.completions) ||
    (v.completions as number) < 0 ||
    !Array.isArray(v.days) ||
    v.days.length > MIN_DAYS ||
    !v.days.every((d) => typeof d === 'string' && DAY.test(d)) ||
    new Set(v.days).size !== v.days.length ||
    !isTime(v.lastCompletionAt) ||
    !isTime(v.attemptAt) ||
    !(v.attemptVersion === null || typeof v.attemptVersion === 'string') ||
    (v.attemptAt === null) !== (v.attemptVersion === null)
  )
    return null;
  return {
    completions: v.completions as number,
    days: [...(v.days as string[])],
    lastCompletionAt: v.lastCompletionAt as number | null,
    attemptAt: v.attemptAt as number | null,
    attemptVersion: v.attemptVersion as string | null,
  };
}
