import { countJob } from './checks.ts';
import { sayDay } from './days.ts';
import type { Job } from './types.ts';
import { count, GEAR, open } from './words.ts';

/** The job in a few lines of plain text, for a message. The serials themselves are in the PDF and the CSV. */
export function jobText(job: Job): string {
  const { modules, mapped } = countJob(job);
  const still = open(job);
  const strings = job.strands.map((s) => `String ${s.label}: ${count(s.path.length, 'module')}`);
  const gear = job.gear.map((g) =>
    [`${GEAR[g.kind]}:`, g.make, g.model, g.serial].filter((t) => t.trim() !== '').join(' '),
  );
  const swaps = job.faces.flatMap((f) => f.spots).reduce((n, s) => n + s.swaps.length, 0);
  return [
    [job.name, job.ref].filter((t) => t !== '').join(', '),
    sayDay(job.day),
    `${mapped} of ${count(modules, 'module')} mapped on ${count(job.faces.length, 'roof face')}`,
    ...strings,
    ...gear,
    ...(swaps > 0 ? [count(swaps, 'module replaced', 'modules replaced')] : []),
    ...(still === '' ? [] : [`Still open: ${still}`]),
  ].join('\n');
}
