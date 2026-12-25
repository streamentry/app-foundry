import { modulesOf, modulesOn, type Module } from './board.ts';
import type { Face, Job, Place } from './types.ts';

/** How a serial differs from the ones around it. `at` counts from 1, as people do. */
export type Odd =
  | { readonly kind: 'length'; readonly want: number }
  | { readonly kind: 'start'; readonly want: string }
  | { readonly kind: 'sign'; readonly at: number; readonly want: 'digit' | 'letter' };

/** Fewer than this many others are no pattern. */
const ENOUGH = 4;
/** Share of the others that must agree. A mixed pallet stays below it, so it raises nothing. */
const MOSTLY = 0.75;
/** For one sign it takes nearly all of them, because serials carry a few random signs. */
const NEARLY_ALL = 0.9;
const START = 3;

type Tally = Map<string, number>;
const add = (t: Tally, k: string): void => {
  t.set(k, (t.get(k) ?? 0) + 1);
};
const signOf = (c: string | undefined): 'digit' | 'letter' | 'other' =>
  c === undefined ? 'other' : /\d/.test(c) ? 'digit' : /[A-Z]/.test(c) ? 'letter' : 'other';

export type Batch = { readonly size: number; readonly counts: ReadonlyMap<string, number> };
/** Counts lengths, beginnings and kinds of sign once, so that each serial is then judged without going over the others. */
export function batchOf(serials: readonly string[]): Batch {
  const counts: Tally = new Map();
  for (const s of serials) {
    add(counts, `length ${s.length}`);
    add(counts, `start ${s.length} ${s.slice(0, START)}`);
    for (let i = 0; i < s.length; i += 1) add(counts, `sign ${s.length} ${i} ${signOf(s[i])}`);
  }
  return { size: serials.length, counts };
}

/** What nearly everybody else has: the value and its count, leaving out the serial itself when it is one of the batch. */
export function oddIn(batch: Batch, serial: string, counted: boolean): Odd | null {
  const self = counted ? 1 : 0;
  const others = batch.size - self;
  if (others < ENOUGH) return null;
  const n = (k: string): number => batch.counts.get(k) ?? 0;
  const share = (k: string, of: number): number => n(k) / of;
  // With this many alike it is the pallet of another make, not a mistake.
  const start = `start ${serial.length} ${serial.slice(0, START)}`;
  const settled = n(start) - self >= ENOUGH;
  for (const k of settled ? [] : batch.counts.keys())
    if (k.startsWith('length ') && k !== `length ${serial.length}` && share(k, others) >= MOSTLY)
      return { kind: 'length', want: Number(k.slice(7)) };
  const peers = n(`length ${serial.length}`) - self;
  if (peers < ENOUGH) return null;
  const group = `start ${serial.length} `;
  for (const k of batch.counts.keys())
    if (k.startsWith(group) && k !== start && share(k, peers) >= MOSTLY)
      return settled ? null : { kind: 'start', want: k.slice(group.length) };
  for (let i = 0; i < serial.length; i += 1)
    for (const want of ['digit', 'letter'] as const)
      if (
        signOf(serial[i]) !== want &&
        share(`sign ${serial.length} ${i} ${want}`, peers) >= NEARLY_ALL
      )
        return { kind: 'sign', at: i + 1, want };
  return null;
}

const mapped = (list: readonly Module[]): Module[] => list.filter((m) => m.spot.serial !== '');
/** The modules a serial is compared with: its face, or the whole job while the face has too few. */
export function neighbours(job: Job, face: Face): Module[] {
  const near = mapped(modulesOn(face));
  return near.length > ENOUGH ? near : mapped(modulesOf(job));
}

const NEAREST = 6;
const LEAST_STEM = 3;
/** The beginning that the nearest serials share, to start a typed one with. Empty when they share none. */
export function stem(face: Face, place: Place): string {
  const far = (m: Module): number =>
    Math.abs(m.place.row - place.row) + Math.abs(m.place.col - place.col);
  const near = mapped(modulesOn(face))
    .filter((m) => far(m) > 0)
    .sort((a, b) => far(a) - far(b))
    .slice(0, NEAREST)
    .map((m) => m.spot.serial);
  const [first, ...rest] = near;
  if (first === undefined || rest.length === 0) return '';
  let end = first.length;
  for (const s of rest) while (!s.startsWith(first.slice(0, end))) end -= 1;
  return end >= LEAST_STEM ? first.slice(0, end) : '';
}
