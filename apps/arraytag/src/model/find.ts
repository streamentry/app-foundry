import { modulesOf } from './board.ts';
import type { Job, Swap } from './types.ts';

export type Hit = {
  readonly jobId: string;
  readonly key: string;
  readonly serial: string;
  /** Set when the serial is one that was taken off the roof. */
  readonly swap: Swap | null;
};
export const LEAST_QUERY = 3;
export const MOST_HITS = 100;

/** Serials that contain what was typed. The whole serial comes first, then endings, then the rest; new jobs before old. */
export function findSerial(jobs: readonly Job[], query: string): Hit[] {
  const q = query.normalize('NFKC').replace(/\s/g, '').toUpperCase();
  if (q.length < LEAST_QUERY) return [];
  const rank = (serial: string): number =>
    serial === q ? 0 : serial.endsWith(q) ? 1 : serial.includes(q) ? 2 : 3;
  const hits = [...jobs]
    .sort((a, b) => b.madeAt - a.madeAt)
    .flatMap((job) =>
      modulesOf(job).flatMap(({ key, spot }): Hit[] => [
        { jobId: job.id, key, serial: spot.serial, swap: null },
        ...spot.swaps.map((swap) => ({ jobId: job.id, key, serial: swap.old, swap })),
      ]),
    )
    .filter((h) => rank(h.serial) < 3);
  return hits.sort((a, b) => rank(a.serial) - rank(b.serial)).slice(0, MOST_HITS);
}
