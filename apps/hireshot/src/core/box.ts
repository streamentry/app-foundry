import { inspectHires, MOST_HIRES, MOST_PICTURE_BYTES } from './check.ts';
import { list, moment, orNull, raw, text, whole } from './field.ts';
import type { Hire, Shot } from './hire.ts';
import { filesOf } from './pairs.ts';
import { shotPath } from './paths.ts';
import { inspectSettings, type Settings } from './settings.ts';
import { MOST_VIEWS } from './views.ts';

/**
 * The backup file. One file, written and read in pieces, so that a season of pictures never has to fit into memory:
 *
 *   head (16 bytes) · every picture, one after the other · index (JSON) · tail (48 bytes)
 *
 * The tail says how long the index is and carries its SHA-256; the index carries length and SHA-256 of every picture.
 * A file that was cut short has no tail, and a file whose parts do not add up to its size is refused.
 */
const bytes = (words: string): Uint8Array => new TextEncoder().encode(words);
export const HEAD = bytes('HIRESHOT-BACKUP\n');
const SEAL = 'HSINDEX1';
const DIGITS = 8;
const SHA_BYTES = 32;
export const TAIL_BYTES = SEAL.length + DIGITS + SHA_BYTES;
export const MOST_INDEX = 30_000_000;
const FORMAT = 1;

export type Packed = { readonly file: string; readonly bytes: number; readonly sha: string };
export type Placed = Packed & { readonly offset: number };
export type Box = {
  readonly savedAt: number;
  readonly settings: Settings;
  readonly hires: readonly Hire[];
  readonly pictures: readonly Placed[];
};
type Contents = Omit<Box, 'pictures'> & { readonly pictures: readonly Packed[] };
export type BoxFault = 'not-ours' | 'newer' | 'damaged' | 'no-room' | 'unread';
export type BoxRead =
  { readonly ok: true; readonly box: Box } | { readonly ok: false; readonly why: BoxFault };
export const BOX_FAULTS: Readonly<Record<BoxFault, string>> = {
  'not-ours': 'This is not a Hireshot backup.',
  newer: 'A newer Hireshot made this backup. Update the app, then restore it.',
  damaged: 'This backup is damaged or incomplete, so nothing was taken from it.',
  'no-room': 'The phone has too little free storage for these pictures.',
  unread: 'The file could not be read. Copy it to this phone and try again.',
};

export const indexOf = (contents: Contents): Uint8Array =>
  bytes(JSON.stringify({ app: 'hireshot', format: FORMAT, ...contents }));

export function tailOf(length: number, sha: Uint8Array): Uint8Array {
  const tail = new Uint8Array(TAIL_BYTES);
  tail.set(bytes(SEAL + String(length).padStart(DIGITS, '0')));
  tail.set(sha, SEAL.length + DIGITS);
  return tail;
}
export const hex = (data: Uint8Array): string =>
  Array.from(data, (b) => b.toString(16).padStart(2, '0')).join('');
export const isHead = (data: Uint8Array): boolean =>
  data.length === HEAD.length && HEAD.every((b, i) => data[i] === b);

export function readTail(
  tail: Uint8Array,
): { readonly length: number; readonly sha: string } | null {
  if (tail.length !== TAIL_BYTES) return null;
  const words = String.fromCharCode(...tail.slice(0, SEAL.length + DIGITS));
  const digits = words.slice(SEAL.length);
  if (!words.startsWith(SEAL) || !/^\d{8}$/.test(digits)) return null;
  const length = Number(digits);
  return length > 0 && length <= MOST_INDEX
    ? { length, sha: hex(tail.slice(SEAL.length + DIGITS)) }
    : null;
}

const damaged: BoxRead = { ok: false, why: 'damaged' };

/** Reads the index of a file of `size` bytes. Every record and every picture entry has to be sound. */
export function readIndex(json: string, size: number): BoxRead {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return damaged;
  }
  const known = orNull(() => raw(value));
  if (known === null) return damaged;
  if (known.app !== 'hireshot') return { ok: false, why: 'not-ours' };
  if (typeof known.format === 'number' && known.format > FORMAT) return { ok: false, why: 'newer' };
  const hires = inspectHires(known.hires);
  const settings = inspectSettings(known.settings);
  const packed = orNull(() => list(known.pictures, MOST_HIRES * MOST_VIEWS * 2).map(readPacked));
  const savedAt = orNull(() => moment(known.savedAt));
  if (known.format !== FORMAT || !hires || !settings || !packed || savedAt === null) return damaged;

  // Every picture belongs to a hire and every hire has its pictures: the same names on both sides, each one once.
  const wanted = new Set(hires.flatMap(filesOf));
  const present = new Set(packed.map((p) => p.file));
  const linked =
    present.size === packed.length &&
    present.size === wanted.size &&
    packed.every((p) => wanted.has(p.file));
  let offset = HEAD.length;
  const pictures = packed.map((p) => {
    const placed = { ...p, offset };
    offset += p.bytes;
    return placed;
  });
  const whole = offset + bytes(json).length + TAIL_BYTES === size;
  return linked && whole ? { ok: true, box: { savedAt, settings, hires, pictures } } : damaged;
}
function readPacked(value: unknown): Packed {
  const { file, bytes: length, sha } = raw(value);
  return {
    // The link to a hire is checked by the caller, and a hire takes only paths in the app's own shape.
    file: text(file, 200, 1),
    bytes: whole(length, 1, MOST_PICTURE_BYTES),
    sha: /^[0-9a-f]{64}$/.test(text(sha, 64)) ? String(sha) : text(null, 0),
  };
}

type Renamed = { readonly hires: readonly Hire[]; readonly names: ReadonlyMap<string, string> };
/**
 * New file names for everything, so that a restore only ever adds files. `names` leads from the old to the new. A hire
 * whose id is `taken` by a record that cannot be read gets a new id as well, and both are kept.
 */
export function refile(
  hires: readonly Hire[],
  newId: () => string,
  taken: ReadonlySet<string> = new Set(),
): Renamed {
  const names = new Map<string, string>();
  const moved = hires.map((hire) => {
    const id = taken.has(hire.id) ? newId() : hire.id;
    const move = (shot: Shot | null): Shot | null => {
      if (shot === null || shot.file === null) return shot;
      const file = shotPath(id, newId());
      names.set(shot.file, file);
      return { ...shot, file };
    };
    return {
      ...hire,
      id,
      views: hire.views.map((v) => ({ ...v, out: move(v.out), back: move(v.back) })),
    };
  });
  return { hires: moved, names };
}

/** Pictures that are no longer on the phone cannot be packed; the hire keeps their times. */
export function without(hires: readonly Hire[], missing: ReadonlySet<string>): readonly Hire[] {
  const keep = (shot: Shot | null): Shot | null =>
    shot?.file != null && missing.has(shot.file) ? { ...shot, file: null } : shot;
  return hires.map((h) => ({
    ...h,
    views: h.views.map((v) => ({ ...v, out: keep(v.out), back: keep(v.back) })),
  }));
}
