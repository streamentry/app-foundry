import { isDay } from './day.ts';
import { GRID } from './spot.ts';
import { LONGEST, type Length } from './tape.ts';
import {
  HEAD_TROUBLES,
  PART_TROUBLES,
  type Day,
  type Head,
  type Part,
  type Picture,
  type Place,
  type Repair,
  type Station,
  type Tape,
  type Trouble,
  type View,
  type Yard,
} from './types.ts';

/** Every way to change a yard. Each takes a yard and gives a new one, or refuses and changes nothing. */
export type RefusalCode =
  | 'number_taken'
  | 'bad_number'
  | 'gone'
  | 'double_id'
  | 'bad_spot'
  | 'bad_trouble'
  | 'nothing_said'
  | 'bad_day'
  | 'bad_cost'
  | 'bad_length'
  | 'full';
export class Refusal extends Error {
  readonly code: RefusalCode;
  constructor(code: RefusalCode) {
    super(code);
    this.name = 'Refusal';
    this.code = code;
  }
}
const refuse = (code: RefusalCode): never => {
  throw new Refusal(code);
};
const need = (fine: boolean, code: RefusalCode): void => {
  if (!fine) refuse(code);
};

export const LIMITS = {
  views: 12,
  stations: 48,
  heads: 2000,
  parts: 100,
  repairs: 5000,
  name: 40,
  line: 120,
  note: 500,
  cost: 999_999_99,
} as const;
export const HIGHEST_NUMBER = 99;

const BLANK = { date: null, ticked: [], finishedOn: null };
export const EMPTY_YARD: Yard = {
  views: [],
  stations: [],
  heads: [],
  parts: [],
  repairs: [],
  season: { startup: BLANK, midseason: BLANK, winterize: BLANK },
};

const cut = (text: string, most: number): string => [...text].slice(0, most).join('').trim();
/** One line: no control characters, single spaces, cut between characters and never inside one. */
export const oneLine = (text: string, most: number): string =>
  cut(text.replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, ' ').trim(), most);
/** A note may have line breaks. */
export const manyLines = (text: string, most: number = LIMITS.note): string =>
  cut(
    text
      .replace(/\r\n?/g, '\n')
      .replace(/[^\P{Cc}\n]/gu, ' ')
      .trim(),
    most,
  );

const said = (text: string, most: number): string => {
  const line = oneLine(text, most);
  need(line !== '', 'nothing_said');
  return line;
};
const swap = <T extends { readonly id: string }>(
  all: readonly T[],
  id: string,
  next: (one: T) => T,
): readonly T[] => {
  need(
    all.some((one) => one.id === id),
    'gone',
  );
  return all.map((one) => (one.id === id ? next(one) : one));
};
const without = <T extends { readonly id: string }>(
  all: readonly T[],
  id: string,
): readonly T[] => {
  need(
    all.some((one) => one.id === id),
    'gone',
  );
  return all.filter((one) => one.id !== id);
};
const fresh = (y: Yard, id: string): void =>
  need(
    ![y.views, y.stations, y.heads, y.parts, y.repairs].some((all) => all.some((x) => x.id === id)),
    'double_id',
  );
const room = (count: number, most: number): void => need(count < most, 'full');

const inPicture = (n: number): boolean => Number.isInteger(n) && n >= 0 && n <= GRID;
const placed = (y: Yard, { view, u, v }: Place): Place => {
  need(inPicture(u) && inPicture(v), 'bad_spot');
  need(
    y.views.some((one) => one.id === view),
    'gone',
  );
  return { view, u, v };
};
const known = (y: Yard, station: string): void =>
  need(
    y.stations.some((s) => s.id === station),
    'gone',
  );

/** A picture belongs to one view or one card. Two owners would lose it together, and `checkYard` refuses such a yard. */
const ownPicture = (y: Yard, picture: Picture | null, owner: string): void =>
  need(
    picture === null ||
      (!y.views.some((v) => v.id !== owner && v.picture?.file === picture.file) &&
        !y.parts.some((p) => p.id !== owner && p.photo?.file === picture.file)),
    'double_id',
  );

// Views

export function addView(y: Yard, view: View): Yard {
  room(y.views.length, LIMITS.views);
  fresh(y, view.id);
  ownPicture(y, view.picture, view.id);
  return { ...y, views: [...y.views, { ...view, name: said(view.name, LIMITS.name) }] };
}
export function editView(
  y: Yard,
  id: string,
  patch: Partial<Pick<View, 'name' | 'picture'>>,
): Yard {
  ownPicture(y, patch.picture ?? null, id);
  const views = swap(y.views, id, (v) => ({
    ...v,
    ...patch,
    name: patch.name === undefined ? v.name : said(patch.name, LIMITS.name),
  }));
  return { ...y, views };
}

/** Repairs of heads that go are kept with their station: the pipe is still the same. */
function dropHeads(y: Yard, goes: (head: Head) => boolean): Yard {
  const gone = new Map(y.heads.filter(goes).map((h) => [h.id, h.station]));
  if (gone.size === 0) return y;
  return {
    ...y,
    heads: y.heads.filter((h) => !gone.has(h.id)),
    repairs: y.repairs.map((r) => {
      const station = r.about.kind === 'head' ? gone.get(r.about.id) : undefined;
      return station === undefined ? r : { ...r, about: { kind: 'station', id: station } };
    }),
  };
}
/** The heads on it go too. A buried part is only taken off the picture: its tapes still lead to it. */
export function removeView(y: Yard, id: string): Yard {
  const views = without(y.views, id);
  const next = dropHeads(y, (h) => h.at.view === id);
  return {
    ...next,
    views,
    parts: next.parts.map((p) => (p.at?.view === id ? { ...p, at: null } : p)),
  };
}

// Stations

const goodNumber = (y: Yard, no: number, self: string | null): void => {
  need(Number.isInteger(no) && no >= 1 && no <= HIGHEST_NUMBER, 'bad_number');
  need(!y.stations.some((s) => s.no === no && s.id !== self), 'number_taken');
};
const byNumber = (stations: readonly Station[]): readonly Station[] =>
  [...stations].sort((a, b) => a.no - b.no);

/** The lowest number that is still free, or null when the controller is full. */
export function nextNumber(y: Yard): number | null {
  const taken = new Set(y.stations.map((s) => s.no));
  for (let no = 1; no <= HIGHEST_NUMBER; no += 1) if (!taken.has(no)) return no;
  return null;
}
export function addStation(
  y: Yard,
  station: { readonly id: string; readonly no: number; readonly addedOn: Day },
): Yard {
  room(y.stations.length, LIMITS.stations);
  fresh(y, station.id);
  goodNumber(y, station.no, null);
  const { id, no, addedOn } = station;
  const added: Station = { id, no, name: '', waters: '', runtime: '', walkedOn: null, addedOn };
  return { ...y, stations: byNumber([...y.stations, added]) };
}
export function editStation(
  y: Yard,
  id: string,
  patch: Partial<Pick<Station, 'no' | 'name' | 'waters' | 'runtime'>>,
): Yard {
  if (patch.no !== undefined) goodNumber(y, patch.no, id);
  const stations = swap(y.stations, id, (s) => ({
    ...s,
    no: patch.no ?? s.no,
    name: oneLine(patch.name ?? s.name, LIMITS.name),
    waters: oneLine(patch.waters ?? s.waters, LIMITS.line),
    runtime: oneLine(patch.runtime ?? s.runtime, LIMITS.line),
  }));
  return { ...y, stations: byNumber(stations) };
}
export const walked = (y: Yard, id: string, on: Day): Yard => ({
  ...y,
  stations: swap(y.stations, id, (s) => ({ ...s, walkedOn: on })),
});
/** Its heads and all their repairs go with it. */
export function removeStation(y: Yard, id: string): Yard {
  const stations = without(y.stations, id);
  const next = dropHeads(y, (h) => h.station === id);
  return {
    ...next,
    stations,
    parts: next.parts.map((p) =>
      p.serves.includes(id) ? { ...p, serves: p.serves.filter((s) => s !== id) } : p,
    ),
    repairs: next.repairs.filter((r) => !(r.about.kind === 'station' && r.about.id === id)),
  };
}

// Flags

export function addHead(y: Yard, head: Head): Yard {
  room(y.heads.length, LIMITS.heads);
  fresh(y, head.id);
  known(y, head.station);
  const next = { ...head, at: placed(y, head.at), note: manyLines(head.note) };
  return { ...y, heads: [...y.heads, next] };
}
export function editHead(
  y: Yard,
  id: string,
  patch: Partial<Pick<Head, 'head' | 'station' | 'note'>>,
): Yard {
  if (patch.station !== undefined) known(y, patch.station);
  return {
    ...y,
    heads: swap(y.heads, id, (h) => ({
      ...h,
      ...patch,
      note: manyLines(patch.note ?? h.note),
    })),
  };
}
const isHead = (y: Yard, id: string): boolean => y.heads.some((h) => h.id === id);

/** Moves a head or a part. A part that was on no picture is put on one. */
export function moveFlag(y: Yard, id: string, to: Place): Yard {
  const at = placed(y, to);
  return isHead(y, id)
    ? { ...y, heads: swap(y.heads, id, (h) => ({ ...h, at })) }
    : { ...y, parts: swap(y.parts, id, (p) => ({ ...p, at })) };
}
export function removeHead(y: Yard, id: string): Yard {
  need(isHead(y, id), 'gone');
  return dropHeads(y, (h) => h.id === id);
}

const goodLength = (length: Length | null): void =>
  need(
    length === null || (Number.isInteger(length) && length > 0 && length <= LONGEST),
    'bad_length',
  );
const goodTape = (tape: Tape | null): Tape | null => {
  if (tape === null) return null;
  goodLength(tape.length);
  return { from: said(tape.from, LIMITS.name), length: tape.length };
};
/** Adds a part or replaces the one with the same id. */
export function savePart(y: Yard, part: Part): Yard {
  ownPicture(y, part.photo, part.id);
  goodLength(part.between);
  goodLength(part.depth);
  part.serves.forEach((id) => known(y, id));
  const next: Part = {
    ...part,
    name: oneLine(part.name, LIMITS.name),
    note: manyLines(part.note),
    serves: y.stations.filter((s) => part.serves.includes(s.id)).map((s) => s.id),
    at: part.at === null ? null : placed(y, part.at),
    first: goodTape(part.first),
    second: goodTape(part.second),
  };
  if (y.parts.some((p) => p.id === part.id))
    return { ...y, parts: swap(y.parts, part.id, () => next) };
  room(y.parts.length, LIMITS.parts);
  fresh(y, part.id);
  return { ...y, parts: [...y.parts, next] };
}
export const removePart = (y: Yard, id: string): Yard => ({
  ...y,
  parts: without(y.parts, id),
  repairs: y.repairs.filter((r) => !(r.about.kind === 'part' && r.about.id === id)),
});

// Problems and repairs

const setTrouble = (y: Yard, id: string, trouble: Trouble | null): Yard =>
  isHead(y, id)
    ? { ...y, heads: swap(y.heads, id, (h) => ({ ...h, trouble })) }
    : { ...y, parts: swap(y.parts, id, (p) => ({ ...p, trouble })) };

export function mark(y: Yard, id: string, trouble: Trouble): Yard {
  const allowed: readonly string[] = isHead(y, id) ? HEAD_TROUBLES : PART_TROUBLES;
  need(allowed.includes(trouble.what), 'bad_trouble');
  need(isDay(trouble.since), 'bad_day');
  return setTrouble(y, id, { ...trouble, note: oneLine(trouble.note, LIMITS.line) });
}
/** Takes the mark off without a repair: it was nothing, or it went away. */
export const unmark = (y: Yard, id: string): Yard => setTrouble(y, id, null);

export const troubleOf = (y: Yard, { kind, id }: Repair['about']): Trouble | null => {
  if (kind === 'station') return null;
  const all: readonly (Head | Part)[] = kind === 'head' ? y.heads : y.parts;
  return all.find((one) => one.id === id)?.trouble ?? null;
};

/** Writes a repair down. With `closes` the open problem ends with it. */
export function logRepair(y: Yard, repair: Omit<Repair, 'closed'>, closes: boolean): Yard {
  room(y.repairs.length, LIMITS.repairs);
  fresh(y, repair.id);
  need(isDay(repair.on), 'bad_day');
  const { kind, id } = repair.about;
  const all = { head: y.heads, part: y.parts, station: y.stations }[kind];
  need(
    all.some((one) => one.id === id),
    'gone',
  );
  const { cost } = repair;
  need(cost === null || (Number.isInteger(cost) && cost >= 0 && cost <= LIMITS.cost), 'bad_cost');
  const open = closes ? troubleOf(y, repair.about) : null;
  const entry: Repair = {
    id: repair.id,
    on: repair.on,
    about: { kind, id },
    did: said(repair.did, LIMITS.line),
    part: oneLine(repair.part, LIMITS.name),
    cost,
    closed: open?.what ?? null,
  };
  const next = open === null ? y : unmark(y, id);
  return { ...next, repairs: [...next.repairs, entry] };
}
export const removeRepair = (y: Yard, id: string): Yard => ({
  ...y,
  repairs: without(y.repairs, id),
});
