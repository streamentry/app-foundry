import { modulesOf, type Module } from './board.ts';
import { batchOf, neighbours, oddIn, type Batch, type Odd } from './pattern.ts';
import type { Job } from './types.ts';

export type Check =
  | { kind: 'twin'; key: string; serial: string; others: readonly string[] }
  | { kind: 'odd'; key: string; serial: string; odd: Odd }
  | { kind: 'count'; strandId: string; have: number; want: number }
  | { kind: 'empty'; key: string };

export function countJob(job: Job): { readonly modules: number; readonly mapped: number } {
  const all = modulesOf(job);
  return { modules: all.length, mapped: all.filter((m) => m.spot.serial !== '').length };
}

function twins(filled: readonly Module[]): Check[] {
  const places = new Map<string, string[]>();
  for (const m of filled) places.set(m.spot.serial, [...(places.get(m.spot.serial) ?? []), m.key]);
  return filled.flatMap((m): Check[] => {
    const others = (places.get(m.spot.serial) ?? []).filter((k) => k !== m.key);
    return others.length === 0 ? [] : [{ kind: 'twin', key: m.key, serial: m.spot.serial, others }];
  });
}

function odds(job: Job, filled: readonly Module[]): Check[] {
  const batches = new Map<string, Batch>(
    job.faces.map((f) => [f.id, batchOf(neighbours(job, f).map((m) => m.spot.serial))]),
  );
  return filled.flatMap((m): Check[] => {
    const batch = batches.get(m.face.id);
    if (m.spot.okay || batch === undefined) return [];
    const odd = oddIn(batch, m.spot.serial, true);
    return odd === null ? [] : [{ kind: 'odd', key: m.key, serial: m.spot.serial, odd }];
  });
}

/** Everything about a job that does not add up, the likely mistakes first. */
export function checkJob(job: Job): Check[] {
  const all = modulesOf(job);
  const filled = all.filter((m) => m.spot.serial !== '');
  const counts = job.strands.flatMap(({ id, planned, path }): Check[] =>
    planned === null || planned === path.length
      ? []
      : [{ kind: 'count', strandId: id, have: path.length, want: planned }],
  );
  const empty = all
    .filter((m) => m.spot.serial === '')
    .map((m): Check => ({ kind: 'empty', key: m.key }));
  return [...twins(filled), ...odds(job, filled), ...counts, ...empty];
}

/** Every module is mapped and nothing is left to check. A job without a roof is not finished, only empty. */
export const isDone = (job: Job): boolean =>
  countJob(job).modules > 0 && checkJob(job).length === 0;
