import { useMemo } from 'react';
import { computeUnits, dialState, segmentSeconds, sessionUnits, type DialState, type Session, type UnitsResult } from '../domain/index.ts';

export interface TimerModel {
  readonly dial: DialState;
  readonly units: UnitsResult;
  /** Palette tint index for a segment index in `dial.bars`. */
  readonly tintOfSegment: (segmentIndex: number) => number;
  /** Palette tint index for a timed code in this session, or null when it has not been timed. */
  readonly tintOfCode: (code: string) => number | null;
}

/** Everything the dial and the unit panel need for one session at one moment. */
export function useTimerModel(session: Session | null, nowMs: number): TimerModel {
  const timed = useMemo(() => (session ? session.segments.filter((s) => s.timed) : []), [session]);
  const codesKey = useMemo(() => [...new Set(timed.map((s) => s.code))].join('\u0001'), [timed]);
  const segmentKey = useMemo(() => timed.map((s) => s.code).join('\u0001'), [timed]);
  const tintOfCode = useMemo(() => {
    const codes = codesKey ? codesKey.split('\u0001') : [];
    return (code: string): number | null => (codes.includes(code) ? codes.indexOf(code) : null);
  }, [codesKey]);
  const tintOfSegment = useMemo(() => {
    const codes = codesKey ? codesKey.split('\u0001') : [];
    const perSegment = segmentKey ? segmentKey.split('\u0001') : [];
    return (index: number): number => codes.indexOf(perSegment[index] ?? '');
  }, [codesKey, segmentKey]);
  const dial = useMemo(() => dialState(timed.map((s) => segmentSeconds(s, nowMs))), [timed, nowMs]);
  const units = useMemo(() => (session ? sessionUnits(session, nowMs) : computeUnits([])), [session, nowMs]);
  return { dial, units, tintOfSegment, tintOfCode };
}
