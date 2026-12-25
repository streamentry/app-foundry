import type { Face, Job, Place, Spot, Strand } from './types.ts';

/** Reading a job: places, keys, and which string a module is on. */
export const BARE: Spot = Object.freeze({
  off: false,
  serial: '',
  note: '',
  okay: false,
  swaps: Object.freeze([]),
});

export const keyOf = (faceId: string, { row, col }: Place): string => `${faceId}/${row}/${col}`;
/** Only as `keyOf` writes it: "S/00/1" would be a second name for "S/0/1". */
export function readKey(key: string): { readonly faceId: string; readonly place: Place } | null {
  const m = /^(.+)\/(0|[1-9]\d?)\/(0|[1-9]\d?)$/.exec(key);
  return m?.[1] === undefined
    ? null
    : { faceId: m[1], place: { row: Number(m[2]), col: Number(m[3]) } };
}

export const samePlace = (a: Place, b: Place): boolean => a.row === b.row && a.col === b.col;
export const inside = (face: Pick<Face, 'rows' | 'cols'>, { row, col }: Place): boolean =>
  row >= 0 && col >= 0 && row < face.rows && col < face.cols;
export const placeAt = (face: Face, index: number): Place => ({
  row: Math.floor(index / face.cols),
  col: index % face.cols,
});
export const spotAt = (face: Face, place: Place): Spot | undefined =>
  inside(face, place) ? face.spots[place.row * face.cols + place.col] : undefined;
export const faceOf = (job: Job, id: string): Face | undefined =>
  job.faces.find((f) => f.id === id);

export type Module = {
  readonly key: string;
  readonly face: Face;
  readonly place: Place;
  readonly spot: Spot;
};
/** Every place where a module belongs, face by face, row by row. */
export const modulesOf = (job: Job): Module[] => job.faces.flatMap(modulesOn);
export const modulesOn = (face: Face): Module[] =>
  face.spots.flatMap((spot, i) => {
    const place = placeAt(face, i);
    return spot.off ? [] : [{ key: keyOf(face.id, place), face, place, spot }];
  });
export function moduleAt(job: Job, key: string): Module | null {
  const read = readKey(key);
  const face = read === null ? undefined : faceOf(job, read.faceId);
  const spot = read === null || face === undefined ? undefined : spotAt(face, read.place);
  if (read === null || face === undefined || spot === undefined || spot.off) return null;
  return { key, face, place: read.place, spot };
}

export type OnString = { readonly strand: Strand; readonly pos: number };
export function whereIn(job: Job, key: string): OnString | null {
  for (const strand of job.strands) {
    const i = strand.path.indexOf(key);
    if (i >= 0) return { strand, pos: i + 1 };
  }
  return null;
}
/** The same for a whole job at once, for drawing and listing. */
export const stringIndex = (job: Job): ReadonlyMap<string, OnString> =>
  new Map(
    job.strands.flatMap((strand) => strand.path.map((key, i) => [key, { strand, pos: i + 1 }])),
  );
