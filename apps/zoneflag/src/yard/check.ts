import { HIGHEST_NUMBER, LIMITS, manyLines, oneLine } from './change.ts';
import { isDay } from './day.ts';
import { TASKS } from './season.ts';
import { GRID } from './spot.ts';
import { LONGEST } from './tape.ts';
import {
  HEAD_KINDS,
  HEAD_TROUBLES,
  PART_KINDS,
  PART_TROUBLES,
  SEASON_KINDS,
  type Head,
  type Part,
  type Picture,
  type Place,
  type Repair,
  type SeasonList,
  type Station,
  type Tape,
  type Trouble,
  type View,
  type Yard,
} from './types.ts';

/**
 * Reads data from a file or from storage. A value is taken only when every part of it is right; anything else, also an
 * unknown field, is refused as a whole. Nothing is repaired or guessed.
 */
class Wrong extends Error {}
type Reader<T> = (value: unknown) => T;

const test =
  <T>(fine: (value: unknown) => value is T): Reader<T> =>
  (value) => {
    if (!fine(value)) throw new Wrong();
    return value;
  };
const whole = (least: number, most: number): Reader<number> =>
  test((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= least && n <= most);
const oneOf = <T extends string>(all: readonly T[]): Reader<T> =>
  test((x): x is T => typeof x === 'string' && (all as readonly string[]).includes(x));
/** Words as the app itself would have stored them. */
const words = (most: number, tidy: (t: string, most: number) => string, blank = true) =>
  test((t): t is string => typeof t === 'string' && tidy(t, most) === t && (blank || t.length > 0));
const orNull =
  <T>(read: Reader<T>): Reader<T | null> =>
  (value) =>
    value === null ? null : read(value);
const list =
  <T>(read: Reader<T>, most: number): Reader<readonly T[]> =>
  (value) => {
    if (!Array.isArray(value) || value.length > most) throw new Wrong();
    return value.map(read);
  };
const record =
  <T extends object>(fields: { readonly [K in keyof T]-?: Reader<T[K]> }): Reader<T> =>
  (value) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Wrong();
    const names = Object.keys(fields) as (keyof T & string)[];
    const given = value as Readonly<Record<string, unknown>>;
    if (Object.keys(given).length !== names.length || !names.every((n) => Object.hasOwn(given, n)))
      throw new Wrong();
    return Object.fromEntries(names.map((n) => [n, fields[n](given[n])])) as T;
  };

const id = test((x): x is string => typeof x === 'string' && /^[A-Za-z0-9-]{1,64}$/.test(x));
const day = test(isDay);
const name = words(LIMITS.name, oneLine, false);
const maybeName = words(LIMITS.name, oneLine);
const line = words(LIMITS.line, oneLine);
const note = words(LIMITS.note, manyLines);
const length = whole(1, LONGEST);

/** A bare file name: no folder, no way out of the picture folder. */
export const isPictureFile = (x: unknown): x is string =>
  typeof x === 'string' && /^[a-z0-9][a-z0-9-]{3,80}\.jpg$/.test(x);
const picture = record<Picture>({
  file: test(isPictureFile),
  w: whole(1, 8192),
  h: whole(1, 8192),
});
const place = record<Place>({ view: id, u: whole(0, GRID), v: whole(0, GRID) });
const tape = record<Tape>({ from: name, length });
const trouble = <K extends Trouble['what']>(kinds: readonly K[]): Reader<Trouble> =>
  record<Trouble>({ what: oneOf(kinds), since: day, note: line });

const view = record<View>({ id, name, picture: orNull(picture), addedOn: day });
const station = record<Station>({
  id,
  no: whole(1, HIGHEST_NUMBER),
  name: maybeName,
  waters: line,
  runtime: line,
  walkedOn: orNull(day),
  addedOn: day,
});
const head = record<Head>({
  id,
  station: id,
  head: orNull(oneOf(HEAD_KINDS)),
  at: place,
  note,
  trouble: orNull(trouble(HEAD_TROUBLES)),
  addedOn: day,
});
const part = record<Part>({
  id,
  part: oneOf(PART_KINDS),
  name: maybeName,
  serves: list(id, LIMITS.stations),
  at: orNull(place),
  first: orNull(tape),
  second: orNull(tape),
  between: orNull(length),
  depth: orNull(length),
  note,
  photo: orNull(picture),
  trouble: orNull(trouble(PART_TROUBLES)),
  addedOn: day,
});
const repair = record<Repair>({
  id,
  on: day,
  about: record({ kind: oneOf(['head', 'part', 'station'] as const), id }),
  did: words(LIMITS.line, oneLine, false),
  part: maybeName,
  cost: orNull(whole(0, LIMITS.cost)),
  closed: orNull(oneOf([...HEAD_TROUBLES, ...PART_TROUBLES])),
});
const seasonList = (tasks: readonly string[]): Reader<SeasonList> =>
  record<SeasonList>({
    date: orNull(day),
    ticked: list(oneOf(tasks), tasks.length),
    finishedOn: orNull(day),
  });
const yard = record<Yard>({
  views: list(view, LIMITS.views),
  stations: list(station, LIMITS.stations),
  heads: list(head, LIMITS.heads),
  parts: list(part, LIMITS.parts),
  repairs: list(repair, LIMITS.repairs),
  season: record({
    startup: seasonList(TASKS.startup.map((t) => t.id)),
    midseason: seasonList(TASKS.midseason.map((t) => t.id)),
    winterize: seasonList(TASKS.winterize.map((t) => t.id)),
  }),
});

const distinct = (values: readonly unknown[]): boolean => new Set(values).size === values.length;

/** Everything that points somewhere points at something, and nothing is there twice. */
function hangsTogether(y: Yard): boolean {
  const ids = (all: readonly { readonly id: string }[]) => new Set(all.map((x) => x.id));
  const [views, stations] = [ids(y.views), ids(y.stations)];
  const targets = { head: ids(y.heads), part: ids(y.parts), station: stations };
  const files = [...y.views.map((v) => v.picture), ...y.parts.map((p) => p.photo)];
  return (
    distinct(
      [y.views, y.stations, y.heads, y.parts, y.repairs].flatMap((a) => a.map((x) => x.id)),
    ) &&
    distinct(files.filter((f) => f !== null).map((f) => f.file)) &&
    y.stations.every((s, i) => i === 0 || s.no > (y.stations[i - 1]?.no ?? 0)) &&
    y.heads.every((h) => stations.has(h.station) && views.has(h.at.view)) &&
    y.parts.every(
      (p) =>
        distinct(p.serves) &&
        p.serves.every((s) => stations.has(s)) &&
        (p.at === null || views.has(p.at.view)),
    ) &&
    y.repairs.every((r) => targets[r.about.kind].has(r.about.id)) &&
    SEASON_KINDS.every((k) => distinct(y.season[k].ticked))
  );
}

/** The yard in `value`, or null when anything in it is wrong. */
export function checkYard(value: unknown): Yard | null {
  try {
    const read = yard(value);
    return hangsTogether(read) ? read : null;
  } catch (e) {
    if (e instanceof Wrong) return null;
    throw e;
  }
}
