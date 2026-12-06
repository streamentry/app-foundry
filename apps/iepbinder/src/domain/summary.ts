import { addDays, monthKey } from './dates.ts';
import { DUE_WINDOW_DAYS, isOverdue, openActions, type ActionWithMeeting } from './actions.ts';
import { isOpenClaim, openClaimsMinor } from './claims.ts';
import type { Records } from './types.ts';

export interface Overview {
  /** Open actions due within the window or already late. */
  readonly actionsDue: number;
  readonly overdue: number;
  readonly claimsOpenMinor: number;
  readonly claimsOpenCount: number;
  readonly incidentsThisMonth: number;
  /** The next few open actions, soonest first. */
  readonly dueNext: readonly ActionWithMeeting[];
}

export const DUE_NEXT_LIMIT = 5;

/** The cover-sheet figures for one child. */
export function overview(records: Records, childId: string, today: string): Overview {
  const open = openActions(records.meetings, childId);
  const horizon = addDays(today, DUE_WINDOW_DAYS);
  const claims = records.claims.filter((c) => c.childId === childId);
  const month = monthKey(today);
  return {
    actionsDue: open.filter((o) => o.action.dueOn <= horizon).length,
    overdue: open.filter((o) => isOverdue(o.action, today)).length,
    claimsOpenMinor: openClaimsMinor(claims),
    claimsOpenCount: claims.filter(isOpenClaim).length,
    incidentsThisMonth: records.incidents.filter((i) => i.childId === childId && monthKey(i.date) === month).length,
    dueNext: open.slice(0, DUE_NEXT_LIMIT),
  };
}
