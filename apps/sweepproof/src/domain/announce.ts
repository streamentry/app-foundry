import type { ResultState } from './types.ts';

/** Spoken confirmation after one task changes. `marked` counts tasks no longer pending. */
export function resultAnnouncement(taskName: string, state: ResultState, marked: number, total: number): string {
  const outcome: Readonly<Record<ResultState, string>> = {
    done: 'done',
    skipped: 'skipped',
    issue: 'issue noted',
    pending: 'cleared',
  };
  return `${taskName} ${outcome[state]}. ${marked} of ${total} marked.`;
}

/** Spoken confirmation after several tasks in one area are marked done at once. */
export function bulkAnnouncement(area: string, count: number): string {
  return `${count} ${count === 1 ? 'task' : 'tasks'} in ${area} marked done.`;
}

/** Spoken confirmation after a visit is finished. */
export function finishAnnouncement(minutes: number): string {
  return `Visit finished, ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`;
}
