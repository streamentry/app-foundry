import { addHead, mark, removeHead, unmark, walked } from './change.ts';
import type { Spot } from './spot.ts';
import type { Day, Head, HeadKind, Yard } from './types.ts';

/** One round with one station running. The yard is saved at each tap; this only remembers what the taps were. */
export type Step = { readonly did: 'drop' | 'see'; readonly head: string };
export type Walk = {
  readonly station: string;
  readonly view: string;
  /** Set for the next flags until it is changed. */
  readonly kind: HeadKind | null;
  readonly steps: readonly Step[];
};
export type Walking = { readonly yard: Yard; readonly walk: Walk };

export const beginWalk = (yard: Yard, station: string, view: string): Walking => ({
  yard,
  walk: { station, view, kind: null, steps: [] },
});
export const setKind = (walk: Walk, kind: HeadKind | null): Walk => ({ ...walk, kind });
export const showView = (walk: Walk, view: string): Walk => ({ ...walk, view });

/** Heads that got a tap in this walk, dropped or found again. */
export const seen = (walk: Walk): readonly string[] => walk.steps.map((s) => s.head);
/** Flags of this station from earlier days that have had no tap yet. */
export const hollow = ({ yard, walk }: Walking): readonly Head[] => {
  const tapped = new Set(seen(walk));
  return yard.heads.filter((h) => h.station === walk.station && !tapped.has(h.id));
};

/** A tap: on a flag of this station it is seen, anywhere else a new flag is dropped. */
export function tap(
  { yard, walk }: Walking,
  spot: Spot,
  hit: string | null,
  newId: string,
  today: Day,
): Walking {
  const old = yard.heads.find((h) => h.id === hit && h.station === walk.station);
  if (old !== undefined) {
    if (seen(walk).includes(old.id)) return { yard, walk };
    return { yard, walk: { ...walk, steps: [...walk.steps, { did: 'see', head: old.id }] } };
  }
  const next = addHead(yard, {
    id: newId,
    station: walk.station,
    head: walk.kind,
    at: { view: walk.view, u: spot.u, v: spot.v },
    note: '',
    trouble: null,
    addedOn: today,
  });
  return { yard: next, walk: { ...walk, steps: [...walk.steps, { did: 'drop', head: newId }] } };
}

export function undo({ yard, walk }: Walking): Walking {
  const last = walk.steps.at(-1);
  if (last === undefined) return { yard, walk };
  const there = last.did === 'drop' && yard.heads.some((h) => h.id === last.head);
  return {
    yard: there ? removeHead(yard, last.head) : yard,
    walk: { ...walk, steps: walk.steps.slice(0, -1) },
  };
}

/** What Done leads to: nothing was found or known, some flags had no tap, or all is clear. */
export function howToEnd(state: Walking): 'nothing' | 'ask' | 'finish' {
  if (hollow(state).length > 0) return 'ask';
  return state.walk.steps.length === 0 ? 'nothing' : 'finish';
}

/**
 * Dates the station. A head that was tapped has come up, so an old "not popping up" ends. `missing` puts that mark on the
 * flags without a tap, except where a problem is known already.
 */
export function finishWalk(state: Walking, today: Day, missing: boolean): Yard {
  const tapped = new Set(seen(state.walk));
  const up = state.yard.heads.filter((h) => tapped.has(h.id) && h.trouble?.what === 'notup');
  const done = up.reduce((y, h) => unmark(y, h.id), walked(state.yard, state.walk.station, today));
  if (!missing) return done;
  return hollow(state)
    .filter((h) => h.trouble === null)
    .reduce((y, h) => mark(y, h.id, { what: 'notup', since: today, note: '' }), done);
}
