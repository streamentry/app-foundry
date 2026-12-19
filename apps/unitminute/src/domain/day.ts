import { sessionUnits } from './session.ts';
import type { Session } from './types.ts';

/** Totals for one day's sessions. Units of a session whose tie is still open are left out and counted in `awaitingTie`. */
export interface DaySummary {
  readonly sessions: number;
  readonly timedMinutes: number;
  readonly units: number;
  readonly awaitingTie: number;
}

/** Sums the day's sessions. Arithmetic only: the totals are what the rule gives, not a claim total. */
export function daySummary(sessions: readonly Session[], nowMs: number): DaySummary {
  return sessions.reduce<DaySummary>((sum, s) => {
    const u = sessionUnits(s, nowMs);
    return {
      sessions: sum.sessions + 1,
      timedMinutes: sum.timedMinutes + u.timedMinutes,
      units: u.resolved ? sum.units + u.totalUnits : sum.units,
      awaitingTie: u.resolved ? sum.awaitingTie : sum.awaitingTie + 1,
    };
  }, { sessions: 0, timedMinutes: 0, units: 0, awaitingTie: 0 });
}
