import type { Sum } from './coin.ts';
import { MOST_VIEWS, sameName, type ViewKind } from './views.ts';

/** `file` is null once the picture has been cleared or could not be carried over; its time stays. */
export type Shot = {
  readonly file: string | null;
  readonly at: number;
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
};
export type SkipReason = 'blocked' | 'dark' | 'gone' | 'other';
export const SKIP_REASONS: readonly SkipReason[] = ['blocked', 'dark', 'gone', 'other'];
export type Skip = { readonly reason: SkipReason; readonly note: string };

export type View = {
  readonly id: string;
  readonly name: string;
  readonly kind: ViewKind;
  readonly out: Shot | null;
  readonly back: Shot | null;
  /** Why there is no picture from the return. */
  readonly skip: Skip | null;
  /** Damage that was there at pick-up. A mark may have no words: '' is a mark, null is none. */
  readonly damage: string | null;
  readonly changed: string | null;
  readonly outReading: string;
  /** When the outgoing side was last changed after the walk-round had been finished once. Null: never. */
  readonly lateAt: number | null;
  readonly backReading: string;
};
export type Settled =
  | { readonly kind: 'refunded'; readonly minor: number; readonly at: number }
  | { readonly kind: 'kept'; readonly at: number };

export type Hire = {
  readonly id: string;
  readonly thing: string;
  readonly firm: string;
  readonly agreement: string;
  readonly note: string;
  readonly outAt: number;
  readonly dueAt: number | null;
  readonly deposit: Sum | null;
  readonly views: readonly View[];
  /** When the walk-round was finished for the first time. Reopening does not take it back. */
  readonly outFirstAt: number | null;
  readonly outDoneAt: number | null;
  /** The same for the return. */
  readonly backFirstAt: number | null;
  readonly backAt: number | null;
  readonly settled: Settled | null;
  readonly clearedAt: number | null;
};
export type Draft = Pick<
  Hire,
  'thing' | 'firm' | 'agreement' | 'note' | 'outAt' | 'dueAt' | 'deposit'
>;
export type Side = 'out' | 'back';
export type Stage = 'collecting' | 'away' | 'deposit' | 'closed';

export type Fault =
  | 'no-thing'
  | 'no-firm'
  | 'no-views'
  | 'no-name'
  | 'same-name'
  | 'too-many-views'
  | 'too-long'
  | 'due-early'
  | 'sum-zero'
  | 'sum-high'
  | 'no-view'
  | 'no-picture'
  | 'no-reason'
  | 'still-open'
  | 'not-now';
/** `drop` lists picture files that no hire refers to any more. `task` marks a job finished for the first time. */
export type Result =
  | {
      readonly ok: true;
      readonly hire: Hire;
      readonly drop: readonly string[];
      readonly task: boolean;
    }
  | { readonly ok: false; readonly fault: Fault };

export const LENGTHS = {
  thing: 80,
  firm: 80,
  agreement: 60,
  note: 600,
  name: 40,
  mark: 300,
  reading: 24,
};

const no = (fault: Fault): Result => ({ ok: false, fault });
const yes = (hire: Hire, drop: readonly (string | null)[] = [], task = false): Result => ({
  ok: true,
  hire,
  drop: drop.filter((file) => file !== null),
  task,
});

export function stageOf({ outDoneAt, backAt, deposit, settled }: Hire): Stage {
  if (outDoneAt === null) return 'collecting';
  if (backAt === null) return 'away';
  return deposit !== null && settled === null ? 'deposit' : 'closed';
}
export const closedAt = (hire: Hire): number | null =>
  stageOf(hire) === 'closed' ? (hire.settled?.at ?? hire.backAt) : null;

/** Trimmed details, or what is wrong with them. */
function tidy(draft: Draft): Draft | Fault {
  const thing = draft.thing.trim();
  const firm = draft.firm.trim();
  const agreement = draft.agreement.trim();
  const note = draft.note.trim();
  if (thing === '') return 'no-thing';
  if (firm === '') return 'no-firm';
  const long =
    thing.length > LENGTHS.thing ||
    firm.length > LENGTHS.firm ||
    agreement.length > LENGTHS.agreement ||
    note.length > LENGTHS.note;
  if (long) return 'too-long';
  if (draft.dueAt !== null && draft.dueAt < draft.outAt) return 'due-early';
  if (draft.deposit !== null && !(draft.deposit.minor > 0)) return 'sum-zero';
  return {
    thing,
    firm,
    agreement,
    note,
    outAt: draft.outAt,
    dueAt: draft.dueAt,
    deposit: draft.deposit,
  };
}

type NewView = { readonly id: string; readonly name: string; readonly kind: ViewKind };
const blank = ({ id, name, kind }: NewView): View => ({
  id,
  name: name.trim(),
  kind,
  out: null,
  back: null,
  skip: null,
  damage: null,
  changed: null,
  lateAt: null,
  outReading: '',
  backReading: '',
});

export function create(draft: Draft, views: readonly NewView[], id: string): Result {
  const details = tidy(draft);
  if (typeof details === 'string') return no(details);
  if (views.length === 0) return no('no-views');
  const empty: Hire = {
    id,
    ...details,
    views: [],
    outFirstAt: null,
    outDoneAt: null,
    backFirstAt: null,
    backAt: null,
    settled: null,
    clearedAt: null,
  };
  let result = yes(empty);
  for (const view of views) {
    if (!result.ok) return result;
    result = addView(result.hire, view, details.outAt);
  }
  return result;
}

export function amend(hire: Hire, draft: Draft): Result {
  const details = tidy(draft);
  if (typeof details === 'string') return no(details);
  const before = hire.deposit;
  const after = details.deposit;
  const same =
    before?.minor === after?.minor &&
    before?.mark === after?.mark &&
    before?.places === after?.places;
  // A settled sum is history, and a cleared hire has to stay closed.
  if ((hire.settled !== null || hire.clearedAt !== null) && !same) return no('not-now');
  return yes({ ...hire, ...details });
}

/** A change of the outgoing side. Once the walk-round has been finished, it leaves its time behind. */
const onOut = (hire: Hire, view: View, now: number): View =>
  hire.outFirstAt === null ? view : { ...view, lateAt: now };

export function addView(hire: Hire, view: NewView, now: number): Result {
  if (stageOf(hire) !== 'collecting') return no('not-now');
  const name = view.name.trim();
  if (name === '') return no('no-name');
  if (name.length > LENGTHS.name) return no('too-long');
  if (hire.views.length >= MOST_VIEWS) return no('too-many-views');
  if (hire.views.some((v) => sameName(v.name, name))) return no('same-name');
  return yes({ ...hire, views: [...hire.views, onOut(hire, blank(view), now)] });
}

export function dropView(hire: Hire, viewId: string): Result {
  if (stageOf(hire) !== 'collecting') return no('not-now');
  const view = hire.views.find((v) => v.id === viewId);
  if (view === undefined) return no('no-view');
  if (hire.views.length === 1) return no('no-views');
  return yes({ ...hire, views: hire.views.filter((v) => v.id !== viewId) }, [
    view.out?.file ?? null,
  ]);
}

function change(
  hire: Hire,
  viewId: string,
  work: (view: View) => View | Fault,
  drop: (view: View) => string | null = () => null,
): Result {
  const view = hire.views.find((v) => v.id === viewId);
  if (view === undefined) return no('no-view');
  const next = work(view);
  if (typeof next === 'string') return no(next);
  return yes({ ...hire, views: hire.views.map((v) => (v === view ? next : v)) }, [drop(view)]);
}
const openFor = (hire: Hire, side: Side): boolean =>
  stageOf(hire) === (side === 'out' ? 'collecting' : 'away');

export function shoot(hire: Hire, side: Side, viewId: string, shot: Shot): Result {
  if (!openFor(hire, side)) return no('not-now');
  return change(
    hire,
    viewId,
    (v) =>
      side === 'out' ? onOut(hire, { ...v, out: shot }, shot.at) : { ...v, back: shot, skip: null },
    (v) => v[side]?.file ?? null,
  );
}

const readMark = (note: string | null): string | null => (note === null ? null : note.trim());
const tooLong = (note: string | null): boolean => note !== null && note.length > LENGTHS.mark;

/**
 * Damage seen at pick-up. It can be written only while the walk-round is open. A walk-round that was finished can be
 * reopened until the first view has come back; what is written then carries its time, and the report prints it.
 */
export function setDamage(hire: Hire, viewId: string, note: string | null, now: number): Result {
  if (!openFor(hire, 'out')) return no('not-now');
  const damage = readMark(note);
  if (tooLong(damage)) return no('too-long');
  return change(hire, viewId, (v) =>
    v.damage === damage ? v : onOut(hire, { ...v, damage }, now),
  );
}
/** The figure beside a picture. At the return the picture comes first. */
export function setReading(
  hire: Hire,
  side: Side,
  viewId: string,
  typed: string,
  now: number,
): Result {
  if (!openFor(hire, side)) return no('not-now');
  const reading = typed.trim();
  if (reading.length > LENGTHS.reading) return no('too-long');
  return change(hire, viewId, (v) => {
    if (side === 'back') return v.back === null ? 'no-picture' : { ...v, backReading: reading };
    return v.outReading === reading ? v : onOut(hire, { ...v, outReading: reading }, now);
  });
}
export function setChanged(hire: Hire, viewId: string, note: string | null): Result {
  const changed = readMark(note);
  if (tooLong(changed)) return no('too-long');
  return change(hire, viewId, (v) =>
    v.out === null || v.back === null ? 'no-picture' : { ...v, changed },
  );
}

/** Views that were not photographed are left out: at the return there would be nothing to match. */
export function finishOut(hire: Hire, now: number): Result {
  if (!openFor(hire, 'out')) return no('not-now');
  const views = hire.views.filter((v) => v.out !== null);
  return views.length === 0
    ? no('no-picture')
    : yes({ ...hire, views, outFirstAt: hire.outFirstAt ?? now, outDoneAt: now });
}
export function reopenOut(hire: Hire): Result {
  const begun = hire.views.some((v) => v.back !== null || v.skip !== null);
  return !openFor(hire, 'back') || begun ? no('not-now') : yes({ ...hire, outDoneAt: null });
}

export function skip(hire: Hire, viewId: string, reason: SkipReason, note: string): Result {
  if (!openFor(hire, 'back')) return no('not-now');
  const words = note.trim();
  if (reason === 'other' && words === '') return no('no-reason');
  if (words.length > LENGTHS.mark) return no('too-long');
  return change(hire, viewId, (v) =>
    v.back === null ? { ...v, skip: { reason, note: words } } : 'not-now',
  );
}

export function finishBack(hire: Hire, now: number): Result {
  if (!openFor(hire, 'back')) return no('not-now');
  if (hire.views.some((v) => v.back === null && v.skip === null)) return no('still-open');
  return yes(
    { ...hire, backFirstAt: hire.backFirstAt ?? now, backAt: now },
    [],
    hire.backFirstAt === null,
  );
}
export function reopenBack(hire: Hire): Result {
  const settledOrGone = hire.backAt === null || hire.settled !== null || hire.clearedAt !== null;
  return settledOrGone ? no('not-now') : yes({ ...hire, backAt: null });
}

export function settle(hire: Hire, settled: Settled): Result {
  if (stageOf(hire) !== 'deposit' || hire.deposit === null) return no('not-now');
  if (settled.kind === 'refunded') {
    if (!Number.isSafeInteger(settled.minor) || settled.minor <= 0) return no('sum-zero');
    if (settled.minor > hire.deposit.minor) return no('sum-high');
  }
  return yes({ ...hire, settled });
}
export const unsettle = (hire: Hire): Result =>
  hire.settled === null || hire.clearedAt !== null
    ? no('not-now')
    : yes({ ...hire, settled: null });

const gone = (shot: Shot | null): Shot | null => (shot === null ? null : { ...shot, file: null });
/** Frees the space of a closed hire. What was written and when each picture was taken stays. */
export function clearPictures(hire: Hire, now: number): Result {
  if (stageOf(hire) !== 'closed' || hire.clearedAt !== null) return no('not-now');
  const files = hire.views.flatMap((v) => [v.out?.file ?? null, v.back?.file ?? null]);
  const views = hire.views.map((v) => ({ ...v, out: gone(v.out), back: gone(v.back) }));
  return yes({ ...hire, views, clearedAt: now }, files);
}
