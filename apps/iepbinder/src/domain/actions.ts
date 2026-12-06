import { addDays, assertDateKey, daysBetween } from './dates.ts';
import type { ActionDisplay, ActionItem, Meeting } from './types.ts';
import { cleanText, makeActionItem } from './validate.ts';

/** An open action due within this many days (or already late) counts as "due" on the cover sheet. */
export const DUE_WINDOW_DAYS = 7;
/** An open action due within this many days is shown as "Due soon". */
export const DUE_SOON_DAYS = 3;

export function isOverdue(a: ActionItem, today: string): boolean {
  return a.status === 'open' && a.dueOn < assertDateKey(today);
}

export function actionDisplay(a: ActionItem, today: string): ActionDisplay {
  if (a.status !== 'open') return a.status;
  const days = daysBetween(today, a.dueOn);
  if (days < 0) return 'overdue';
  return days <= DUE_SOON_DAYS ? 'dueSoon' : 'open';
}

const assertOpen = (a: ActionItem): void => {
  if (a.status !== 'open') throw new RangeError('Only an open action can be finished');
};

function assertNotFuture(on: string, today: string): string {
  assertDateKey(on);
  if (on > assertDateKey(today)) throw new RangeError('That date is in the future');
  return on;
}

/** OPEN to DONE. */
export function completeAction(a: ActionItem, on: string, today: string): ActionItem {
  assertOpen(a);
  return makeActionItem({ ...a, status: 'done', resolvedOn: assertNotFuture(on, today), dropReason: '' });
}

/** OPEN to DROPPED, with a reason. */
export function dropAction(a: ActionItem, reason: string, on: string, today: string): ActionItem {
  assertOpen(a);
  const clean = cleanText(reason, 'Reason', { required: true });
  return makeActionItem({ ...a, status: 'dropped', resolvedOn: assertNotFuture(on, today), dropReason: clean });
}

export interface ActionEdit { readonly text: string; readonly ownerRole: ActionItem['ownerRole']; readonly dueOn: string }

/** Changes the wording, owner or due date of an action item that is still open. */
export function reviseAction(a: ActionItem, edit: ActionEdit): ActionItem {
  assertOpen(a);
  return makeActionItem({ ...a, text: edit.text, ownerRole: edit.ownerRole, dueOn: edit.dueOn });
}

export function defaultDueDate(today: string): string {
  return addDays(today, DUE_WINDOW_DAYS);
}

export interface ActionWithMeeting {
  readonly action: ActionItem;
  readonly meeting: Meeting;
}

/** Every open action for one child, soonest due first (overdue first). Ties keep meeting date, then id, order. */
export function openActions(meetings: readonly Meeting[], childId: string): readonly ActionWithMeeting[] {
  const out: ActionWithMeeting[] = [];
  for (const meeting of meetings) {
    if (meeting.childId !== childId) continue;
    for (const action of meeting.actions) if (action.status === 'open') out.push({ action, meeting });
  }
  return out.sort((a, b) => a.action.dueOn.localeCompare(b.action.dueOn) || a.meeting.date.localeCompare(b.meeting.date) || a.action.id.localeCompare(b.action.id));
}

export function openCount(meeting: Meeting): number {
  return meeting.actions.filter((a) => a.status === 'open').length;
}

export function overdueCount(meeting: Meeting, today: string): number {
  return meeting.actions.filter((a) => isOverdue(a, today)).length;
}
