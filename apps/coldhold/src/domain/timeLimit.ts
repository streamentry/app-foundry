import { UserError } from './messages.ts';

const REPORT_BASE_MS = 30_000;
const REPORT_MS_PER_READING = 10;

/** How long making a PDF may take before it counts as failed. Generous: a year of readings on a slow phone takes minutes. */
export function reportLimitMs(readings: number): number {
  return REPORT_BASE_MS + readings * REPORT_MS_PER_READING;
}

/**
 * The result of `task`, or an error once `ms` have passed. For system services that can die without an answer. The task itself
 * goes on after that: `discard` gets a result that comes too late, to clean up what it left.
 */
export function within<T>(ms: number, task: Promise<T>, discard: (late: T) => void = () => {}): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      task.then(discard).catch(() => {});
      reject(new UserError('err.generic', undefined, `No answer within ${ms} ms`));
    }, ms);
  });
  return Promise.race([task, late]).finally(() => clearTimeout(timer));
}
