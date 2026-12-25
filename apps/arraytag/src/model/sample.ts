import {
  addFace,
  addStrand,
  keepGear,
  newJob,
  placeSerial,
  switchSpot,
  type Outcome,
} from './job.ts';
import { startRun } from './run.ts';
import { wire } from './job.ts';
import type { Day, Job, Place } from './types.ts';

export const SAMPLE_ID = 'sample';
const S = 'sample-south';
const D = 'sample-dormer';
const SNAKE = { pattern: 'snake', right: true, down: true } as const;

/** An invented roof with a chimney, two strings, one serial entered twice and a last row still to do. */
export function sampleJob(day: Day, now: number): Job {
  let job: Job = {
    ...newJob({ id: SAMPLE_ID, name: 'Sample: Harbor Road 12', ref: 'S-1042', day }, now),
    sample: true,
  };
  const go = (o: Outcome): void => {
    if (o.ok) job = o.job;
  };
  const serial = (n: number): string => `TS4400261${String(1000 + n * 7)}`;
  go(addFace(job, { id: S, name: 'South', rows: 4, cols: 6, lay: 'portrait' }, now));
  go(addFace(job, { id: D, name: 'Dormer', rows: 1, cols: 3, lay: 'landscape' }, now));
  for (const place of [
    { row: 1, col: 4 },
    { row: 1, col: 5 },
  ])
    go(switchSpot(job, S, place, now));
  go(addStrand(job, { id: 'sample-a', label: 'A', planned: 12 }, now));
  go(addStrand(job, { id: 'sample-b', label: 'B', planned: 13 }, now));
  const walk: Place[] = [
    ...[0, 1, 2, 3, 4, 5].map((col) => ({ row: 0, col })),
    ...[3, 2, 1, 0].map((col) => ({ row: 1, col })),
    ...[0, 1, 2, 3, 4, 5].map((col) => ({ row: 2, col })),
    ...[5, 4, 3, 2, 1, 0].map((col) => ({ row: 3, col })),
  ];
  walk.forEach((place, i) => {
    go(wire(job, i < 12 ? 'sample-a' : 'sample-b', `${S}/${place.row}/${place.col}`, now));
    if (i < 19) go(placeSerial(job, S, place, serial(i === 17 ? 13 : i), now));
  });
  for (const col of [0, 1, 2]) go(wire(job, 'sample-b', `${D}/0/${col}`, now));
  go(startRun(job, S, { row: 0, col: 0 }, SNAKE, now));
  go(
    keepGear(
      job,
      {
        id: 'sample-inv',
        kind: 'inverter',
        make: 'Example',
        model: 'EX-8000',
        serial: 'EXI-20077',
      },
      now,
    ),
  );
  return job;
}
