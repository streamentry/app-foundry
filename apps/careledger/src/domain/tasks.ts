import { addDays, addMonthsClamped } from './dates.ts';
import type { Repeat, Task } from './types.ts';
import { makeTask } from './validate.ts';

/** The next due date after `task.dueDate` for a repeating task. Monthly keeps the anchor day and clamps to short months. */
export function nextDueDate(task: Pick<Task, 'dueDate' | 'repeat' | 'anchorDay'>): string | null {
  if (task.repeat === 'weekly') return addDays(task.dueDate, 7);
  if (task.repeat === 'monthly') return addMonthsClamped(task.dueDate, 1, task.anchorDay);
  return null;
}

/** The first occurrence strictly after `today`, stepping from the stored due date so the series keeps its rhythm. */
export function nextDueAfter(task: Pick<Task, 'dueDate' | 'repeat' | 'anchorDay'>, today: string): string | null {
  let current: Pick<Task, 'dueDate' | 'repeat' | 'anchorDay'> = task;
  let due = nextDueDate(current);
  while (due !== null && due <= today) {
    current = { ...task, dueDate: due };
    due = nextDueDate(current);
  }
  return due;
}

export function newTask(fields: { id: string; title: string; dueDate: string; repeat: Repeat }): Task {
  const anchorDay = Number(fields.dueDate.slice(8, 10));
  return makeTask({ ...fields, anchorDay: Number.isInteger(anchorDay) && anchorDay > 0 ? anchorDay : 1, done: false, doneOn: null });
}

export interface Completion {
  readonly done: Task;
  /** The next occurrence of a repeating task, as a new open task. */
  readonly next: Task | null;
}

/** Marks a task done today. A weekly or monthly task also spawns its next occurrence. */
export function completeTask(task: Task, today: string, nextId: () => string): Completion {
  if (task.done) throw new RangeError('That task is already done');
  const done = makeTask({ ...task, done: true, doneOn: today });
  const dueDate = nextDueAfter(task, today);
  const next = dueDate ? makeTask({ ...task, id: nextId(), dueDate, done: false, doneOn: null }) : null;
  return { done, next };
}

/** Only a task that does not repeat can be reopened, because a repeating one has already created its next occurrence. */
export function reopenTask(task: Task): Task {
  if (!task.done) throw new RangeError('That task is not done');
  if (task.repeat !== 'none') throw new RangeError('A repeating task already has its next occurrence');
  return makeTask({ ...task, done: false, doneOn: null });
}

export const isOverdue = (task: Task, today: string): boolean => !task.done && task.dueDate < today;

/** Open tasks by due date first, then done tasks with the most recently finished on top. */
export function sortTasks(tasks: readonly Task[]): readonly Task[] {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (!a.done) return a.dueDate.localeCompare(b.dueDate) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
    return (b.doneOn ?? '').localeCompare(a.doneOn ?? '') || a.id.localeCompare(b.id);
  });
}
