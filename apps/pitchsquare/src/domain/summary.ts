import { estimateTotals, type EstimateTotals } from './estimate.ts';
import type { Job, JobLine, Plane } from './model.ts';
import { sortByPosition } from './model.ts';
import { roofTotals, type RoofTotals } from './roof.ts';

export interface JobSummary {
  readonly job: Job;
  readonly planes: readonly Plane[];
  readonly lines: readonly JobLine[];
  readonly roof: RoofTotals;
  readonly estimate: EstimateTotals;
}

export function summarizeJob(job: Job, planes: readonly Plane[], lines: readonly JobLine[]): JobSummary {
  const jobPlanes = sortByPosition(planes.filter((p) => p.jobId === job.id));
  const jobLines = sortByPosition(lines.filter((l) => l.jobId === job.id));
  const roof = roofTotals(job, jobPlanes);
  return { job, planes: jobPlanes, lines: jobLines, roof, estimate: estimateTotals(job, jobLines, roof) };
}

/** Newest job date first; ties keep a stable order by id. */
export function summarizeJobs(jobs: readonly Job[], planes: readonly Plane[], lines: readonly JobLine[]): JobSummary[] {
  const planesByJob = groupBy(planes, (p) => p.jobId);
  const linesByJob = groupBy(lines, (l) => l.jobId);
  return [...jobs]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .map((job) => summarizeJob(job, planesByJob.get(job.id) ?? [], linesByJob.get(job.id) ?? []));
}

function groupBy<T>(items: readonly T[], key: (item: T) => string): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    const bucket = out.get(k);
    if (bucket) bucket.push(item);
    else out.set(k, [item]);
  }
  return out;
}
