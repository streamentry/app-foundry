import { MOST_MARK, MOST_MINOR, PLACES, type Coin, type Sum } from './coin.ts';
import { demand, list, maybe, moment, oneOf, orNull, raw, text, whole } from './field.ts';
import {
  LENGTHS,
  SKIP_REASONS,
  stageOf,
  type Hire,
  type Settled,
  type Shot,
  type Skip,
  type View,
} from './hire.ts';
import { filesOf } from './pairs.ts';
import { isId, isShotPath } from './paths.ts';
import { MOST_VIEWS, VIEW_KINDS } from './views.ts';

export const MOST_HIRES = 5000;
const MOST_PIXELS = 20_000;
export const MOST_PICTURE_BYTES = 30_000_000;

const id = (value: unknown): string => {
  const known = text(value, 36);
  demand(isId(known));
  return known;
};
export function coin(value: unknown): Coin {
  const { mark, places } = raw(value);
  return { mark: text(mark, MOST_MARK, 1), places: oneOf(places, PLACES) };
}
const sum = (value: unknown): Sum => ({
  minor: whole(raw(value).minor, 1, MOST_MINOR),
  ...coin(value),
});

const shot =
  (hireId: string) =>
  (value: unknown): Shot => {
    const { file, at, width, height, bytes } = raw(value);
    return {
      file: maybe(file, (path) => {
        demand(isShotPath(path, hireId));
        return String(path);
      }),
      at: moment(at),
      width: whole(width, 1, MOST_PIXELS),
      height: whole(height, 1, MOST_PIXELS),
      bytes: whole(bytes, 1, MOST_PICTURE_BYTES),
    };
  };
function skip(value: unknown): Skip {
  const { reason, note } = raw(value);
  const known = { reason: oneOf(reason, SKIP_REASONS), note: text(note, LENGTHS.mark) };
  demand(known.reason !== 'other' || known.note !== '');
  return known;
}
const view =
  (hireId: string) =>
  (value: unknown): View => {
    const v = raw(value);
    const mark = (note: unknown): string => text(note, LENGTHS.mark);
    const known: View = {
      id: id(v.id),
      name: text(v.name, LENGTHS.name, 1),
      kind: oneOf(v.kind, VIEW_KINDS),
      out: maybe(v.out, shot(hireId)),
      back: maybe(v.back, shot(hireId)),
      skip: maybe(v.skip, skip),
      damage: maybe(v.damage, mark),
      changed: maybe(v.changed, mark),
      lateAt: maybe(v.lateAt, moment),
      outReading: text(v.outReading, LENGTHS.reading),
      backReading: text(v.backReading, LENGTHS.reading),
    };
    demand(known.back === null || (known.out !== null && known.skip === null));
    demand(known.changed === null || known.back !== null);
    demand(known.backReading === '' || known.back !== null);
    return known;
  };
function settled(value: unknown): Settled {
  const { kind, minor, at } = raw(value);
  return oneOf(kind, ['refunded', 'kept'] as const) === 'kept'
    ? { kind: 'kept', at: moment(at) }
    : { kind: 'refunded', minor: whole(minor, 1, MOST_MINOR), at: moment(at) };
}

const distinct = (all: readonly string[]): boolean => new Set(all).size === all.length;

/** The rules that `hire.ts` keeps while the app is used, checked on data that did not go through it. */
function demandSound(hire: Hire): void {
  const { views } = hire;
  demand(views.length > 0);
  demand(distinct(views.map((v) => v.id)) && distinct(views.map((v) => v.name.toLowerCase())));
  demand(hire.dueAt === null || hire.dueAt >= hire.outAt);
  if (hire.outDoneAt === null) {
    demand(views.every((v) => v.back === null && v.skip === null));
    demand(hire.backAt === null && hire.backFirstAt === null);
  } else demand(views.every((v) => v.out !== null));
  demand(
    hire.outFirstAt !== null || (hire.outDoneAt === null && views.every((v) => v.lateAt === null)),
  );
  if (hire.backAt === null) demand(hire.settled === null);
  else demand(hire.backFirstAt !== null && views.every((v) => v.back !== null || v.skip !== null));
  if (hire.settled !== null) demand(hire.deposit !== null);
  if (hire.settled?.kind === 'refunded') demand(hire.settled.minor <= (hire.deposit?.minor ?? 0));
  if (hire.clearedAt !== null) demand(stageOf(hire) === 'closed' && filesOf(hire).length === 0);
}

function hire(value: unknown): Hire {
  const h = raw(value);
  const hireId = id(h.id);
  const known: Hire = {
    id: hireId,
    thing: text(h.thing, LENGTHS.thing, 1),
    firm: text(h.firm, LENGTHS.firm, 1),
    agreement: text(h.agreement, LENGTHS.agreement),
    note: text(h.note, LENGTHS.note),
    outAt: moment(h.outAt),
    dueAt: maybe(h.dueAt, moment),
    deposit: maybe(h.deposit, sum),
    views: list(h.views, MOST_VIEWS).map(view(hireId)),
    outFirstAt: maybe(h.outFirstAt, moment),
    outDoneAt: maybe(h.outDoneAt, moment),
    backFirstAt: maybe(h.backFirstAt, moment),
    backAt: maybe(h.backAt, moment),
    settled: maybe(h.settled, settled),
    clearedAt: maybe(h.clearedAt, moment),
  };
  demandSound(known);
  return known;
}

/** The hire with its known fields only, or null when anything in it is not as the app would have written it. */
export const inspectHire = (value: unknown): Hire | null => orNull(() => hire(value));

/** All hires or none: one that is unsound, or two that share an id or a picture, refuse the whole collection. */
export const inspectHires = (value: unknown): readonly Hire[] | null =>
  orNull(() => {
    const all = list(value, MOST_HIRES).map(hire);
    demand(distinct(all.map((h) => h.id)) && distinct(all.flatMap(filesOf)));
    return all;
  });
