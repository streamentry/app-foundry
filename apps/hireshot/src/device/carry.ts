import { Platform } from 'react-native';
import { CryptoDigestAlgorithm, digest, randomUUID } from 'expo-crypto';
import { File, FileMode, Paths, type FileHandle } from 'expo-file-system';
import {
  HEAD,
  hex,
  indexOf,
  isHead,
  MOST_INDEX,
  readIndex,
  readTail,
  refile,
  TAIL_BYTES,
  tailOf,
  without,
  type Box,
  type BoxFault,
  type Packed,
  type Placed,
} from '../core/box.ts';
import { filesOf } from '../core/pairs.ts';
import { dayOf } from '../core/time.ts';
import { drop, folderFor, pictureFile, purge } from '../shelf/pictures.ts';
import { commit, look } from '../shelf/store.ts';
import { replan } from './bell.ts';
import { dropParcel, inParcel, newParcel, send } from './parcel.ts';

const sha = async (data: Uint8Array<ArrayBuffer>): Promise<Uint8Array> =>
  new Uint8Array(await digest(CryptoDigestAlgorithm.SHA256, data));
/** A copy that owns its memory, as the native side wants it. */
const own = (data: Uint8Array): Uint8Array<ArrayBuffer> => new Uint8Array(data);

async function pack(handle: FileHandle): Promise<number> {
  const { hires, settings } = look();
  await handle.writeBytes(own(HEAD));
  const pictures: Packed[] = [];
  const missing = new Set<string>();
  for (const file of hires.flatMap(filesOf)) {
    const source = pictureFile(file);
    if (!source.exists || source.size === 0) {
      missing.add(file);
      continue;
    }
    const data = await source.bytes();
    await handle.writeBytes(data);
    pictures.push({ file, bytes: data.length, sha: hex(await sha(data)) });
  }
  const kept = without(hires, missing);
  const index = own(indexOf({ savedAt: Date.now(), settings, hires: kept, pictures }));
  await handle.writeBytes(index);
  await handle.writeBytes(own(tailOf(index.length, await sha(index))));
  // A backup that this app would refuse later is worse than none.
  const size = pictures.reduce((sum, p) => sum + p.bytes, HEAD.length + index.length + TAIL_BYTES);
  const sound = index.length <= MOST_INDEX && readIndex(new TextDecoder().decode(index), size).ok;
  if (!sound) throw new Error('the backup could not be read back');
  return missing.size;
}

export type Sent = {
  readonly sent: boolean;
  /** Pictures that are not on the phone any more. */
  readonly missing: number;
  /** Hires that cannot be read here. They and their pictures are not in the backup. */
  readonly unread: number;
};
/** Writes everything that can be read into one file, picture by picture, and hands it to the share sheet. */
export async function sendBox(): Promise<Sent> {
  let missing = 0;
  const unread = look().unread.length;
  const sent = await send(
    `Hireshot backup ${dayOf(Date.now())}.hireshot`,
    { mimeType: 'application/octet-stream', UTI: 'public.data' },
    async (file) => {
      file.create();
      const handle = file.open(FileMode.WriteOnly);
      try {
        missing = await pack(handle);
      } finally {
        handle.close();
      }
    },
  );
  return sent ? { sent, missing, unread } : { sent, missing: 0, unread: 0 };
}

export type Picked =
  | { readonly ok: true; readonly box: Box; readonly parcel: string }
  | { readonly ok: false; readonly why: BoxFault };

async function readBox(parcel: string): Promise<Picked> {
  const file = inParcel(parcel, INCOMING);
  const { size } = file;
  if (size < HEAD.length + TAIL_BYTES) return { ok: false, why: 'not-ours' };
  const handle = file.open(FileMode.ReadOnly);
  const read = async (offset: number, length: number): Promise<Uint8Array<ArrayBuffer>> => {
    handle.offset = offset;
    return handle.readBytes(length);
  };
  try {
    if (!isHead(await read(0, HEAD.length))) return { ok: false, why: 'not-ours' };
    const tail = readTail(await read(size - TAIL_BYTES, TAIL_BYTES));
    const start = tail === null ? -1 : size - TAIL_BYTES - tail.length;
    if (tail === null || start < HEAD.length) return { ok: false, why: 'damaged' };
    const index = await read(start, tail.length);
    if (hex(await sha(index)) !== tail.sha) return { ok: false, why: 'damaged' };
    const found = readIndex(new TextDecoder().decode(index), size);
    return found.ok ? { ...found, parcel } : found;
  } finally {
    handle.close();
  }
}

const INCOMING = 'incoming.hireshot';
/** The user picks a file. Null when none was picked. Nothing on the shelf changes here. */
export async function pickBox(): Promise<Picked | null> {
  try {
    const { canceled, result } = await File.pickFileAsync({ mimeTypes: '*/*' });
    if (canceled) return null;
    // A file from another app may not allow jumping about in it, so the work is done on a copy.
    const parcel = newParcel();
    try {
      await result.copy(inParcel(parcel, INCOMING));
    } catch (error) {
      dropParcel(parcel);
      throw error;
    }
    // On iOS the picker made a copy of its own, as large as the backup. On Android it is the user's file.
    if (Platform.OS === 'ios') drop(result.uri);
    const read = await readBox(parcel).catch((): Picked => ({ ok: false, why: 'unread' }));
    if (!read.ok) dropParcel(parcel);
    return read;
  } catch {
    return { ok: false, why: 'unread' };
  }
}

const SPARE_ROOM = 50_000_000;
const isJpeg = (data: Uint8Array): boolean =>
  data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;

async function unpackPicture(handle: FileHandle, from: Placed, to: string): Promise<boolean> {
  handle.offset = from.offset;
  const data = await handle.readBytes(from.bytes);
  if (data.length !== from.bytes || !isJpeg(data) || hex(await sha(data)) !== from.sha)
    return false;
  folderFor(to);
  const file = pictureFile(to);
  file.create();
  const target = file.open(FileMode.WriteOnly);
  try {
    await target.writeBytes(data);
  } finally {
    target.close();
  }
  return true;
}

/**
 * Takes a backup in. `replace` puts it in the place of everything here; `add` brings only hires that are not here.
 * Pictures come first, under new names, and are on the list of files to delete until the last step, one transaction,
 * switches over. Until then the phone keeps exactly what it had.
 */
export async function unpack(
  { box, parcel }: Extract<Picked, { ok: true }>,
  how: 'replace' | 'add',
): Promise<'done' | BoxFault> {
  const here = look();
  const known = new Set(here.hires.map((h) => h.id));
  const unread = new Set(here.unread.map((row) => row.id));
  const wanted = how === 'add' ? box.hires.filter((h) => !known.has(h.id)) : box.hires;
  const { hires, names } = refile(wanted, randomUUID, unread);
  const parts = box.pictures.filter((p) => names.has(p.file));
  const total = parts.reduce((sum, p) => sum + p.bytes, 0);
  if (Paths.availableDiskSpace < total + SPARE_ROOM) return 'no-room';

  const fresh = [...names.values()];
  if (commit({ doom: fresh }) !== 'saved') return 'no-room';
  let fault: BoxFault | null = null;
  try {
    const handle = inParcel(parcel, INCOMING).open(FileMode.ReadOnly);
    try {
      for (const part of parts) {
        if (await unpackPicture(handle, part, names.get(part.file) ?? '')) continue;
        fault = 'damaged';
        break;
      }
    } finally {
      handle.close();
    }
  } catch {
    fault = 'no-room';
  }
  const leaving = how === 'replace' ? look().hires : [];
  const old = leaving.flatMap(filesOf);
  if (fault === null) {
    const outcome = commit({
      remove: leaving.map((h) => h.id),
      put: hires,
      doom: old,
      spare: fresh,
      ...(how === 'replace' ? { settings: box.settings } : {}),
    });
    if (outcome !== 'saved') fault = 'no-room';
  }
  purge(fault === null ? old : fresh);
  if (fault !== null) return fault;
  dropParcel(parcel);
  void replan();
  return 'done';
}
