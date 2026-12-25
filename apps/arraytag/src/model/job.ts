import {
  BARE,
  faceOf,
  inside,
  keyOf,
  placeAt,
  readKey,
  samePlace,
  spotAt,
  whereIn,
} from './board.ts';
import { walkFrom } from './walk.ts';
import {
  MOST,
  type Day,
  type Face,
  type Gear,
  type Job,
  type Place,
  type Spot,
  type Strand,
  type Swap,
  type Way,
} from './types.ts';

export { whereIn };

export type Refusal =
  | 'gone'
  | 'no-module'
  | 'holds-serial'
  | 'has-history'
  | 'no-serial'
  | 'same-serial'
  | 'no-name'
  | 'same-name'
  | 'size'
  | 'full'
  | 'run-over'
  | 'moved-on'
  | 'no-start'
  | 'nothing-left';
export type Outcome = { ok: true; job: Job } | { ok: false; why: Refusal };

const no = (why: Refusal): Outcome => ({ ok: false, why });
const fold = (s: string): string => s.trim().toLowerCase();

export const newJob = (
  { id, name, ref = '', day, note = '' }: Pick<Job, 'id' | 'name' | 'day'> & Partial<Job>,
  now: number,
): Job => ({
  id,
  name,
  ref,
  day,
  note,
  faces: [],
  strands: [],
  gear: [],
  madeAt: now,
  changedAt: now,
  sentAt: null,
  sample: false,
});

/** `quiet` changes are about how somebody works, not about the roof, so a copy handed over earlier is still true. */
export function withFace(
  job: Job,
  faceId: string,
  next: (face: Face) => Face,
  now: number,
  quiet = false,
): Outcome {
  if (faceOf(job, faceId) === undefined) return no('gone');
  const faces = job.faces.map((f) => (f.id === faceId ? next(f) : f));
  return { ok: true, job: { ...job, faces, changedAt: quiet ? job.changedAt : now } };
}

type Told = Spot | Refusal;
function withSpot(
  job: Job,
  faceId: string,
  place: Place,
  next: (spot: Spot) => Told,
  now: number,
): Outcome {
  const face = faceOf(job, faceId);
  const spot = face === undefined ? undefined : spotAt(face, place);
  if (face === undefined || spot === undefined) return no('gone');
  const told = next(spot);
  if (typeof told === 'string') return no(told);
  const index = place.row * face.cols + place.col;
  const spots = face.spots.map((s, i) => (i === index ? told : s));
  return withFace(job, faceId, (f) => ({ ...f, spots }), now);
}

export function editJob(
  job: Job,
  patch: Partial<Pick<Job, 'name' | 'ref' | 'day' | 'note'>>,
  now: number,
): Outcome {
  if (patch.name !== undefined && patch.name.trim() === '') return no('no-name');
  return { ok: true, job: { ...job, ...patch, changedAt: now } };
}

// Faces

type Size = Pick<Face, 'rows' | 'cols'>;
export const sizeFits = ({ rows, cols }: Size): boolean =>
  [rows, cols].every((n) => Number.isInteger(n) && n >= 1) &&
  rows <= MOST.rows &&
  cols <= MOST.cols;

function nameTrouble(job: Job, name: string, except?: string): Refusal | null {
  if (name.trim() === '') return 'no-name';
  const taken = job.faces.some((f) => f.id !== except && fold(f.name) === fold(name));
  return taken ? 'same-name' : null;
}

export function addFace(
  job: Job,
  face: Pick<Face, 'id' | 'name' | 'rows' | 'cols' | 'lay'>,
  now: number,
): Outcome {
  const trouble =
    faceOf(job, face.id) === undefined ? nameTrouble(job, face.name) : ('same-name' as const);
  if (trouble !== null) return no(trouble);
  if (!sizeFits(face)) return no('size');
  if (job.faces.length >= MOST.faces) return no('full');
  const spots = Array.from({ length: face.rows * face.cols }, () => BARE);
  const made: Face = { ...face, name: face.name.trim(), spots, run: null };
  return { ok: true, job: { ...job, faces: [...job.faces, made], changedAt: now } };
}

export function editFace(
  job: Job,
  faceId: string,
  patch: Partial<Pick<Face, 'name' | 'lay'>>,
  now: number,
): Outcome {
  const trouble = patch.name === undefined ? null : nameTrouble(job, patch.name, faceId);
  if (trouble !== null) return no(trouble);
  return withFace(
    job,
    faceId,
    (f) => ({ ...f, ...patch, name: (patch.name ?? f.name).trim() }),
    now,
  );
}

const holds = (s: Spot): boolean => s.serial !== '' || s.swaps.length > 0 || s.note !== '';

const dropKeys = (strands: readonly Strand[], gone: (key: string) => boolean): Strand[] =>
  strands.map((s) => (s.path.some(gone) ? { ...s, path: s.path.filter((k) => !gone(k)) } : s));

/** How many places on strings a smaller size would cut off. They hold no serial, so nothing else would tell. */
export function wiredBeyond(job: Job, faceId: string, rows: number, cols: number): number {
  const cut = (key: string): boolean => {
    const read = readKey(key);
    return read?.faceId === faceId && !inside({ rows, cols }, read.place);
  };
  return job.strands.flatMap((s) => s.path).filter(cut).length;
}

/** Rows and columns are added and removed at the far end. A place with anything written on it is never cut off. */
export function sizeFace(
  job: Job,
  faceId: string,
  rows: number,
  cols: number,
  now: number,
): Outcome {
  const face = faceOf(job, faceId);
  if (face === undefined) return no('gone');
  if (!sizeFits({ rows, cols })) return no('size');
  const size = { rows, cols };
  if (face.spots.some((s, i) => holds(s) && !inside(size, placeAt(face, i))))
    return no('holds-serial');
  const spots = Array.from(
    { length: rows * cols },
    (_, i) => spotAt(face, { row: Math.floor(i / cols), col: i % cols }) ?? BARE,
  );
  const run =
    face.run !== null && inside(size, face.run.from)
      ? { ...face.run, skipped: face.run.skipped.filter((p) => inside(size, p)) }
      : null;
  const cutOff = (key: string): boolean => {
    const read = readKey(key);
    return read !== null && read.faceId === faceId && !inside(size, read.place);
  };
  const cut = { ...job, strands: dropKeys(job.strands, cutOff) };
  return withFace(cut, faceId, (f) => ({ ...f, ...size, spots, run }), now);
}

export function removeFace(job: Job, faceId: string, now: number): Outcome {
  if (faceOf(job, faceId) === undefined) return no('gone');
  return {
    ok: true,
    job: {
      ...job,
      faces: job.faces.filter((f) => f.id !== faceId),
      strands: dropKeys(job.strands, (k) => readKey(k)?.faceId === faceId),
      changedAt: now,
    },
  };
}

/** A module belongs here, or none does (a skylight, a chimney, the edge of the roof). */
export function switchSpot(job: Job, faceId: string, place: Place, now: number): Outcome {
  const done = withSpot(
    job,
    faceId,
    place,
    (s) => (holds(s) ? 'holds-serial' : { ...BARE, off: !s.off }),
    now,
  );
  if (!done.ok) return done;
  const key = keyOf(faceId, place);
  return { ok: true, job: { ...done.job, strands: dropKeys(done.job.strands, (k) => k === key) } };
}

// Serials

/** Writes a serial, or corrects one. Correcting is not a swap: the module is the same one. */
export const placeSerial = (job: Job, faceId: string, place: Place, serial: string, now: number) =>
  withSpot(
    job,
    faceId,
    place,
    (s) => {
      if (s.off) return 'no-module';
      const last = s.swaps.at(-1);
      const swaps =
        last === undefined ? s.swaps : [...s.swaps.slice(0, -1), { ...last, fresh: serial }];
      return { ...s, serial, swaps, okay: s.okay && s.serial === serial };
    },
    now,
  );

export const clearSerial = (job: Job, faceId: string, place: Place, now: number): Outcome =>
  withSpot(
    job,
    faceId,
    place,
    (s) => (s.swaps.length > 0 ? 'has-history' : { ...s, serial: '', okay: false }),
    now,
  );

export const noteSpot = (job: Job, faceId: string, place: Place, note: string, now: number) =>
  withSpot(job, faceId, place, (s) => (s.off ? 'no-module' : { ...s, note }), now);

export const markOkay = (job: Job, faceId: string, place: Place, now: number): Outcome =>
  withSpot(job, faceId, place, (s) => (s.serial === '' ? 'no-serial' : { ...s, okay: true }), now);

export function swapModule(
  job: Job,
  faceId: string,
  place: Place,
  how: Omit<Swap, 'old'> & { readonly day: Day },
  now: number,
): Outcome {
  return withSpot(
    job,
    faceId,
    place,
    (s) => {
      if (s.serial === '') return 'no-serial';
      if (s.serial === how.fresh) return 'same-serial';
      if (s.swaps.length >= MOST.swaps) return 'full';
      const { day, fresh, reason, note } = how;
      const swap: Swap = { day, old: s.serial, fresh, reason, note };
      return { ...s, serial: fresh, okay: false, swaps: [...s.swaps, swap] };
    },
    now,
  );
}

/** The last swap was entered by mistake: the module from before is back. */
export const takeSwapBack = (job: Job, faceId: string, place: Place, now: number): Outcome =>
  withSpot(
    job,
    faceId,
    place,
    (s) => {
      const last = s.swaps.at(-1);
      return last === undefined
        ? 'nothing-left'
        : { ...s, serial: last.old, okay: false, swaps: s.swaps.slice(0, -1) };
    },
    now,
  );

// Strings

const withStrands = (job: Job, strands: readonly Strand[], now: number): Outcome => ({
  ok: true,
  job: { ...job, strands, changedAt: now },
});
const labelTrouble = (job: Job, label: string, except?: string): Refusal | null => {
  if (label.trim() === '') return 'no-name';
  const taken = job.strands.some((s) => s.id !== except && fold(s.label) === fold(label));
  return taken ? 'same-name' : null;
};

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const freeLabel = (job: Job): string =>
  [...LETTERS].find((l) => labelTrouble(job, l) === null) ?? '';

export function addStrand(
  job: Job,
  { id, label, planned }: Pick<Strand, 'id' | 'label' | 'planned'>,
  now: number,
): Outcome {
  if (job.strands.length >= MOST.strands) return no('full');
  const trouble = job.strands.some((s) => s.id === id) ? 'same-name' : labelTrouble(job, label);
  if (trouble !== null) return no(trouble);
  const used = new Set(job.strands.map((s) => s.look));
  let look = 0;
  while (used.has(look)) look += 1;
  const strand: Strand = { id, label: label.trim(), look, planned, path: [] };
  return withStrands(job, [...job.strands, strand], now);
}

export function editStrand(
  job: Job,
  id: string,
  patch: Partial<Pick<Strand, 'label' | 'planned'>>,
  now: number,
): Outcome {
  if (!job.strands.some((s) => s.id === id)) return no('gone');
  const trouble = patch.label === undefined ? null : labelTrouble(job, patch.label, id);
  if (trouble !== null) return no(trouble);
  const next = job.strands.map((s) =>
    s.id === id ? { ...s, ...patch, label: (patch.label ?? s.label).trim() } : s,
  );
  return withStrands(job, next, now);
}

export const removeStrand = (job: Job, id: string, now: number): Outcome =>
  job.strands.some((s) => s.id === id)
    ? withStrands(
        job,
        job.strands.filter((s) => s.id !== id),
        now,
      )
    : no('gone');

/** Puts a module at the end of a string, taking it off the string it was on. On the same string: takes it off. */
export function wire(job: Job, strandId: string, key: string, now: number): Outcome {
  const read = readKey(key);
  const face = read === null ? undefined : faceOf(job, read.faceId);
  const spot = read === null || face === undefined ? undefined : spotAt(face, read.place);
  if (spot === undefined || !job.strands.some((s) => s.id === strandId)) return no('gone');
  if (spot.off) return no('no-module');
  const off = whereIn(job, key)?.strand.id === strandId;
  const next = dropKeys(job.strands, (k) => k === key).map((s) =>
    s.id === strandId && !off ? { ...s, path: [...s.path, key] } : s,
  );
  return withStrands(job, next, now);
}

/** Runs a string on from its last module, the way it was walked so far, up to the planned count or the end of the face. */
export function wireOn(job: Job, strandId: string, faceId: string, way: Way, now: number): Outcome {
  const face = faceOf(job, faceId);
  const strand = job.strands.find((s) => s.id === strandId);
  if (face === undefined || strand === undefined) return no('gone');
  const here = strand.path.map(readKey).filter((k) => k?.faceId === faceId);
  const [first, last] = [here[0]?.place, here.at(-1)?.place];
  if (first === undefined || last === undefined) return no('no-start');
  // The first two modules show which way the string was begun. That counts for more than the chosen arrows.
  const second = here[1]?.place ?? first;
  const right = second.col === first.col ? way.right : second.col > first.col;
  const down = second.row === first.row ? way.down : second.row > first.row;
  const begun: Way = { ...way, right, down };
  // From the first module, so that going back and forth is in step with the rows already done.
  const whole = walkFrom(face, first, begun);
  const reached = whole.findIndex((p) => samePlace(p, last));
  const ahead = reached >= 0 ? whole.slice(reached + 1) : walkFrom(face, last, begun).slice(1);
  const free = ahead.map((p) => keyOf(faceId, p)).filter((k) => whereIn(job, k) === null);
  const room = strand.planned === null ? free.length : strand.planned - strand.path.length;
  const more = free.slice(0, Math.max(0, room));
  if (more.length === 0) return no('nothing-left');
  const next = job.strands.map((s) => (s === strand ? { ...s, path: [...s.path, ...more] } : s));
  return withStrands(job, next, now);
}

// Equipment

export function keepGear(job: Job, gear: Gear, now: number): Outcome {
  if ([gear.make, gear.model, gear.serial].every((t) => t.trim() === '')) return no('no-name');
  const known = job.gear.some((g) => g.id === gear.id);
  if (!known && job.gear.length >= MOST.gear) return no('full');
  const list = known ? job.gear.map((g) => (g.id === gear.id ? gear : g)) : [...job.gear, gear];
  return { ok: true, job: { ...job, gear: list, changedAt: now } };
}
export const removeGear = (job: Job, id: string, now: number): Outcome => ({
  ok: true,
  job: { ...job, gear: job.gear.filter((g) => g.id !== id), changedAt: now },
});
