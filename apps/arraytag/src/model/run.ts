import { faceOf, inside, samePlace, spotAt } from './board.ts';
import { walkFrom } from './walk.ts';
import { clearSerial, placeSerial, withFace, type Refusal } from './job.ts';
import type { Face, Job, Place, Way } from './types.ts';

/** What a run just did, so that it can be taken back. */
export type Step = {
  readonly did: 'land' | 'skip';
  readonly faceId: string;
  readonly place: Place;
  readonly serial: string;
};
export type Stepped = { ok: true; job: Job; step: Step } | { ok: false; why: Refusal };

export const walk = (face: Face): Place[] =>
  face.run === null ? [] : walkFrom(face, face.run.from, face.run.way);

const open = (face: Face): Place[] => {
  const skipped = face.run?.skipped ?? [];
  return walk(face).filter(
    (p) => spotAt(face, p)?.serial === '' && !skipped.some((s) => samePlace(s, p)),
  );
};
/** Where the next serial lands: the first empty place of the walk. Null when the run is over or none was started. */
export const nextPlace = (face: Face): Place | null => open(face)[0] ?? null;
export const runLeft = (face: Face): number => open(face).length;

export function startRun(job: Job, faceId: string, from: Place, way: Way, now: number) {
  const face = faceOf(job, faceId);
  if (face === undefined || !inside(face, from)) return { ok: false, why: 'gone' } as const;
  return withFace(job, faceId, (f) => ({ ...f, run: { from, way, skipped: [] } }), now, true);
}

/** A run over the whole face, from the corner where this way of walking begins. What is mapped is passed over. */
export function cornerRun(job: Job, faceId: string, way: Way, now: number) {
  const face = faceOf(job, faceId);
  if (face === undefined) return { ok: false, why: 'gone' } as const;
  const from = { row: way.down ? 0 : face.rows - 1, col: way.right ? 0 : face.cols - 1 };
  return startRun(job, faceId, from, way, now);
}

export function landNext(job: Job, faceId: string, serial: string, now: number): Stepped {
  const face = faceOf(job, faceId);
  if (face === undefined) return { ok: false, why: 'gone' };
  const place = nextPlace(face);
  if (place === null) return { ok: false, why: 'run-over' };
  const done = placeSerial(job, faceId, place, serial, now);
  return done.ok ? { ...done, step: { did: 'land', faceId, place, serial } } : done;
}

export function skipNext(job: Job, faceId: string, now: number): Stepped {
  const face = faceOf(job, faceId);
  const place = face === undefined ? null : nextPlace(face);
  if (place === null) return { ok: false, why: 'run-over' };
  const done = withFace(
    job,
    faceId,
    (f) => (f.run === null ? f : { ...f, run: { ...f.run, skipped: [...f.run.skipped, place] } }),
    now,
    true,
  );
  return done.ok ? { ...done, step: { did: 'skip', faceId, place, serial: '' } } : done;
}

/** Undo. A serial is only taken off if it is still the one that landed. */
export function takeBack(job: Job, { did, faceId, place, serial }: Step, now: number) {
  const face = faceOf(job, faceId);
  const spot = face === undefined ? undefined : spotAt(face, place);
  if (spot === undefined) return { ok: false, why: 'gone' } as const;
  if (did === 'land')
    return spot.serial === serial
      ? clearSerial(job, faceId, place, now)
      : ({ ok: false, why: 'moved-on' } as const);
  const back = (f: Face): Face =>
    f.run === null
      ? f
      : { ...f, run: { ...f.run, skipped: f.run.skipped.filter((s) => !samePlace(s, place)) } };
  return withFace(job, faceId, back, now, true);
}
