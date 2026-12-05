import { computeUnits, type UnitInput, type UnitsResult } from './units.ts';
import { assertStamp } from './dates.ts';
import {
  MAX_SEGMENT_MINUTES, MAX_SEGMENTS, STALE_AFTER_MINUTES, type Segment, type ServiceLabel, type Session, type SessionStatus,
} from './types.ts';
import { cleanClientCode, cleanText, intIn, makeSession } from './validate.ts';

/** Session state machine: running to paused and back, then finished (minutes confirmed), then logged (read-only). */
const TRANSITIONS: Readonly<Record<SessionStatus, readonly SessionStatus[]>> = {
  running: ['paused', 'finished'],
  paused: ['running', 'finished'],
  finished: ['logged'],
  logged: [],
};

export function assertSessionTransition(from: SessionStatus, to: SessionStatus): void {
  if (!TRANSITIONS[from].includes(to)) throw new RangeError(`A ${from} session cannot become ${to}`);
}

export const isActive = (s: Session): boolean => s.status === 'running' || s.status === 'paused';

export function activeSegment(s: Session): Segment | null {
  return s.segments.find((x) => x.stoppedAt === null) ?? null;
}

export function elapsedSeconds(startedAt: string, nowMs: number): number {
  return Math.max(0, Math.floor((nowMs - Date.parse(startedAt)) / 1000));
}

/** Whole minutes of a segment: floor(elapsed seconds / 60) while it runs, its stored minutes after. */
export function segmentMinutes(seg: Segment, nowMs: number): number {
  if (!seg.timed) return 0;
  if (seg.stoppedAt === null) return Math.min(MAX_SEGMENT_MINUTES, Math.floor(elapsedSeconds(seg.startedAt, nowMs) / 60));
  return seg.minutes;
}

/** Seconds the dial draws for a timed segment. A stopped segment draws its confirmed minutes. */
export function segmentSeconds(seg: Segment, nowMs: number): number {
  if (!seg.timed) return 0;
  return seg.stoppedAt === null ? elapsedSeconds(seg.startedAt, nowMs) : seg.minutes * 60;
}

export function unitInputs(s: Session, nowMs: number): UnitInput[] {
  return s.segments.map((x) => ({ code: x.code, timed: x.timed, minutes: segmentMinutes(x, nowMs) }));
}

export function sessionUnits(s: Session, nowMs: number): UnitsResult {
  return computeUnits(unitInputs(s, nowMs), s.tiePicks);
}

/** True when the running segment has been going longer than the review limit. */
export function isStale(s: Session, nowMs: number): boolean {
  const seg = activeSegment(s);
  return seg !== null && s.status === 'running' && elapsedSeconds(seg.startedAt, nowMs) > STALE_AFTER_MINUTES * 60;
}

function closeSegment(seg: Segment, requestedIso: string): Segment {
  // A clock that moved backwards must not stop a segment before it started.
  const nowIso = Date.parse(requestedIso) < Date.parse(seg.startedAt) ? seg.startedAt : requestedIso;
  const seconds = elapsedSeconds(seg.startedAt, Date.parse(nowIso));
  if (!seg.timed) return { ...seg, stoppedAt: nowIso };
  if (seconds > STALE_AFTER_MINUTES * 60) return { ...seg, stoppedAt: nowIso, minutes: 0, overrun: true };
  return { ...seg, stoppedAt: nowIso, minutes: Math.floor(seconds / 60), overrun: false };
}

function closeActive(s: Session, nowIso: string): readonly Segment[] {
  return s.segments.map((x) => (x.stoppedAt === null ? closeSegment(x, nowIso) : x));
}

export interface NewSessionRequest {
  readonly id: string;
  readonly number: number;
  readonly clientCode: string;
  readonly date: string;
  readonly now: string;
}

/** An empty paused session; the first service tapped starts it. */
export function newSession(r: NewSessionRequest): Session {
  assertStamp(r.now);
  return makeSession({
    id: r.id, number: r.number, clientCode: cleanClientCode(r.clientCode), date: r.date, status: 'paused', segments: [], tiePicks: [],
    amendedFromId: null, amendReason: '', createdAt: r.now,
  });
}

/**
 * Taps a service label. A timed label stops the running one and starts itself (and resumes a paused session).
 * An untimed label is added once per session and never changes the clock.
 */
export function startSegment(s: Session, label: Pick<ServiceLabel, 'code' | 'timed'>, ctx: { readonly now: string; readonly id: string }): Session {
  assertStamp(ctx.now);
  if (!isActive(s)) throw new RangeError('This session is finished. Start a new session.');
  if (s.segments.length >= MAX_SEGMENTS) throw new RangeError('This session has too many segments');
  if (!label.timed) {
    if (s.segments.some((x) => !x.timed && x.code === label.code)) return s;
    const seg: Segment = { id: ctx.id, code: label.code, timed: false, startedAt: ctx.now, stoppedAt: ctx.now, minutes: 0, overrun: false };
    const open = s.segments.findIndex((x) => x.stoppedAt === null);
    const at = open === -1 ? s.segments.length : open;
    return makeSession({ ...s, segments: [...s.segments.slice(0, at), seg, ...s.segments.slice(at)] });
  }
  const running = activeSegment(s);
  if (running && s.status === 'running' && running.code === label.code) return s;
  const seg: Segment = { id: ctx.id, code: label.code, timed: true, startedAt: ctx.now, stoppedAt: null, minutes: 0, overrun: false };
  return makeSession({ ...s, status: 'running', segments: [...closeActive(s, ctx.now), seg] });
}

export function pauseSession(s: Session, now: string): Session {
  assertSessionTransition(s.status, 'paused');
  return makeSession({ ...s, status: 'paused', segments: closeActive(s, assertStamp(now)) });
}

export function finishSession(s: Session, now: string): Session {
  assertSessionTransition(s.status, 'finished');
  if (s.segments.length === 0) throw new RangeError('Nothing was timed. Discard this session instead.');
  return makeSession({ ...s, status: 'finished', segments: closeActive(s, assertStamp(now)) });
}

/** Edits whole minutes of a stopped timed segment before logging. Clears the review flag and any tie choice. */
export function setSegmentMinutes(s: Session, segmentId: string, minutes: number): Session {
  if (s.status !== 'finished') throw new RangeError('Minutes can be edited only before the session is logged');
  const seg = s.segments.find((x) => x.id === segmentId);
  if (!seg) throw new RangeError('That segment is not in this session');
  if (!seg.timed) throw new RangeError('An untimed service has no minutes');
  const value = intIn(minutes, 0, MAX_SEGMENT_MINUTES, 'Minutes');
  return makeSession({ ...s, tiePicks: [], segments: s.segments.map((x) => (x.id === segmentId ? { ...x, minutes: value, overrun: false } : x)) });
}

/** Records the user's choice among tied codes (an empty list clears it). Throws when the choice does not fit the tie. */
export function setTiePicks(s: Session, picks: readonly string[]): Session {
  if (s.status !== 'finished') throw new RangeError('Tie choices can be changed only before the session is logged');
  if (picks.length === 0) return makeSession({ ...s, tiePicks: [] });
  const tie = computeUnits(unitInputs(s, 0), []).tie;
  if (!tie) throw new RangeError('There is no tie to choose');
  if (picks.length !== tie.slots || new Set(picks).size !== picks.length || !picks.every((p) => tie.codes.includes(p))) {
    throw new RangeError(`Choose ${tie.slots} of the tied codes`);
  }
  return makeSession({ ...s, tiePicks: [...picks] });
}

/** Problems that stop a finished session from being logged, in plain words. Empty when it can be logged. */
export function logBlockers(s: Session): string[] {
  const out: string[] = [];
  if (s.segments.some((x) => x.overrun)) out.push('A segment ran over 12 hours. Edit its minutes first.');
  const units = computeUnits(unitInputs(s, 0), s.tiePicks);
  if (!units.resolved) out.push('Choose who gets the tied unit.');
  return out;
}

export function logSession(s: Session): Session {
  assertSessionTransition(s.status, 'logged');
  const blockers = logBlockers(s);
  if (blockers.length > 0) throw new RangeError(blockers[0] ?? 'This session cannot be logged yet');
  return makeSession({ ...s, status: 'logged' });
}

export interface AmendRequest {
  readonly id: string;
  readonly number: number;
  readonly reason: string;
  readonly now: string;
  readonly newSegmentId: (index: number) => string;
}

/** A correction is a new finished copy that points at the original, which stays logged and untouched. */
export function amendSession(s: Session, r: AmendRequest): Session {
  if (s.status !== 'logged') throw new RangeError('Only a logged session can be amended');
  const reason = cleanText(r.reason, 'Reason', { required: true, max: 200 });
  return makeSession({
    ...s, id: r.id, number: r.number, status: 'finished', amendedFromId: s.id, amendReason: reason, createdAt: assertStamp(r.now),
    segments: s.segments.map((x, i) => ({ ...x, id: r.newSegmentId(i) })), tiePicks: [...s.tiePicks],
  });
}

/** Only sessions that are not logged can be discarded. */
export function assertDiscardable(s: Session): void {
  if (s.status === 'logged') throw new RangeError('A logged session is read-only. Amend it instead.');
}

export function takeSessionNumber(counters: { readonly nextSession: number }): { number: number; counters: { nextSession: number } } {
  return { number: counters.nextSession, counters: { nextSession: counters.nextSession + 1 } };
}

/** Restoring never moves a counter backwards, so a number that was issued is not issued again. */
export function mergeCounters(current: { readonly nextSession: number }, backup: { readonly nextSession: number }): { nextSession: number } {
  return { nextSession: Math.max(current.nextSession, backup.nextSession) };
}

export function formatSessionLabel(number: number): string {
  return `S-${String(number).padStart(4, '0')}`;
}
