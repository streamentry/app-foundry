/**
 * Native review request after repeat use (AGENTS.md "Required review feature"). A completed conversion is a
 * foreground session in which the user typed an amount or changed a unit and then left the converter idle.
 * Eligible after completed conversions on at least three distinct local days; at most one attempt per app
 * version and one per 120 days, and after an attempt only once a later qualifying session has happened.
 * Only local day keys, a capped count, the last attempt time and its version are stored.
 */
export interface ReviewLog {
  readonly days: readonly string[];
  readonly completions: number;
  readonly lastAttempt: { readonly at: number; readonly version: string } | null;
  /** Local day of the latest completion recorded after the last attempt (null if none since). */
  readonly sinceAttempt: string | null;
}

export const EMPTY_REVIEW: ReviewLog = { days: [], completions: 0, lastAttempt: null, sinceAttempt: null };
export const REVIEW_GAP_MS = 120 * 86_400_000;
const MAX_DAYS = 10;

export function dayKey(at: number): string {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Records one completed conversion. */
export function recordCompletion(log: ReviewLog, now: number): ReviewLog {
  const day = dayKey(now);
  const days = log.days.includes(day) ? log.days : [...log.days, day].slice(-MAX_DAYS);
  return {
    days,
    completions: Math.min(log.completions + 1, 1000),
    lastAttempt: log.lastAttempt,
    sinceAttempt: log.lastAttempt ? day : null,
  };
}

/** Whether to ask now, right after a completion was recorded. */
export function reviewDue(log: ReviewLog, version: string, now: number): boolean {
  if (log.completions < 3 || new Set(log.days).size < 3) return false;
  const last = log.lastAttempt;
  if (!last) return true;
  if (last.version === version || now - last.at < REVIEW_GAP_MS) return false;
  return log.sinceAttempt !== null;
}

/** Reserves the attempt before the platform API is called, so a crash or dismissal never causes a retry. */
export function reserveAttempt(log: ReviewLog, version: string, now: number): ReviewLog {
  return { ...log, lastAttempt: { at: now, version }, sinceAttempt: null };
}

export function parseReviewLog(raw: string | null): ReviewLog {
  if (!raw) return EMPTY_REVIEW;
  try {
    const x = JSON.parse(raw) as Record<string, unknown>;
    const days = Array.isArray(x.days) ? x.days.filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-MAX_DAYS) : [];
    const completions = typeof x.completions === 'number' && Number.isInteger(x.completions) && x.completions >= 0 ? Math.min(x.completions, 1000) : 0;
    const la = x.lastAttempt as Record<string, unknown> | null | undefined;
    const lastAttempt = la && typeof la.at === 'number' && Number.isFinite(la.at) && typeof la.version === 'string'
      ? { at: la.at, version: la.version } : null;
    const sinceAttempt = typeof x.sinceAttempt === 'string' && lastAttempt ? x.sinceAttempt : null;
    return { days, completions, lastAttempt, sinceAttempt };
  } catch {
    // An unreadable log only delays the request; it never asks early.
    return { ...EMPTY_REVIEW, lastAttempt: { at: Date.now(), version: '' } };
  }
}
