import type { Card, Grade } from './domain.ts';

export interface Step { cardId: string; before: Card; grade: Grade; requeued: boolean }
export interface Session {
  queue: readonly string[];
  pos: number;
  counts: Readonly<Record<Grade, number>>;
  /** How many times each card id has been re-queued after Again. */
  requeues: Readonly<Record<string, number>>;
  /** Grades in this session, oldest first; the last one can be undone. */
  history: readonly Step[];
}

export function startSession(queue: readonly string[]): Session {
  return { queue: [...queue], pos: 0, counts: { again: 0, good: 0, easy: 0 }, requeues: {}, history: [] };
}

export function currentId(s: Session): string | null {
  return s.queue[s.pos] ?? null;
}

export function isFinished(s: Session): boolean {
  return s.pos >= s.queue.length;
}

/** Records a grade of the current card. `before` is the saved card as it was before grading. Returns s unchanged if finished or before.id !== currentId(s). */
export function answerSession(s: Session, before: Card, g: Grade, maxRequeues: number): Session {
  const id = currentId(s);
  if (id === null || before.id !== id) return s;
  const requeued = g === 'again' && (s.requeues[id] ?? 0) < maxRequeues;
  const step: Step = { cardId: id, before: { ...before }, grade: g, requeued };
  return {
    queue: requeued ? [...s.queue, id] : [...s.queue],
    pos: s.pos + 1,
    counts: { ...s.counts, [g]: s.counts[g] + 1 },
    requeues: requeued ? { ...s.requeues, [id]: (s.requeues[id] ?? 0) + 1 } : { ...s.requeues },
    history: [...s.history, step],
  };
}

/** Undoes the last grade: returns the previous session and the card to restore, or null when there is nothing to undo. */
export function undoSession(s: Session): { session: Session; restore: Card } | null {
  const step = s.history[s.history.length - 1];
  if (!step) return null;
  const requeues: Record<string, number> = { ...s.requeues };
  if (step.requeued) {
    const left = (requeues[step.cardId] ?? 0) - 1;
    if (left > 0) requeues[step.cardId] = left;
    else delete requeues[step.cardId];
  }
  return {
    session: {
      queue: step.requeued ? s.queue.slice(0, -1) : [...s.queue],
      pos: s.pos - 1,
      counts: { ...s.counts, [step.grade]: s.counts[step.grade] - 1 },
      requeues,
      history: s.history.slice(0, -1),
    },
    restore: step.before,
  };
}
