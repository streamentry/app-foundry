import { heldForNeed, openAmount } from './stash.ts';
import type { Stash } from './types.ts';

/** The task a person came for is finished: a need has just been held in full. */
export function heldInFull(before: Stash, after: Stash, needId: string): boolean {
  const was = before.needs.find((n) => n.id === needId);
  const is = after.needs.find((n) => n.id === needId);
  if (!was || !is || openAmount(before, was) === 0 || openAmount(after, is) > 0) return false;
  return heldForNeed(after, needId) > heldForNeed(before, needId);
}

/** A project with yarn in it has just been marked as finished. A dropped one is not a success. */
export function projectFinished(before: Stash, after: Stash, projectId: string): boolean {
  const was = before.projects.find((p) => p.id === projectId);
  const is = after.projects.find((p) => p.id === projectId);
  return (
    was !== undefined &&
    was.status !== 'done' &&
    is?.status === 'done' &&
    after.needs.some((n) => n.projectId === projectId)
  );
}
