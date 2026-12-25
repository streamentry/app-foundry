import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Picker from 'expo-image-picker';
import { freshId } from '../ids.ts';
import { isPictureFile } from '../yard/check.ts';
import type { Picture } from '../yard/types.ts';

/** Long edge in pixels: a view is zoomed into, a photo on a card is not. */
export const VIEW_EDGE = 2048;
export const CARD_EDGE = 1280;
const PAPER_EDGE = 1600;
const QUALITY = 0.72;

/** Looked up each time: the documents folder is another one after an app update. */
const album = (): Directory => new Directory(Paths.document, 'pictures');
const inAlbum = (file: string): File => new File(album(), file);
export function albumReady(): Directory {
  const folder = album();
  if (!folder.exists) folder.create({ intermediates: true, idempotent: true });
  return folder;
}

export const addressOf = (picture: Picture): string => inAlbum(picture.file).uri;
export function isThere(picture: Picture): boolean {
  try {
    return inAlbum(picture.file).exists;
  } catch {
    return false;
  }
}

function forget(uri: string): void {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Only a copy in the cache. The phone clears that by itself.
  }
}

/** Writes the picture anew as a JPEG of a sensible size. Place, camera and time are not in the copy. */
async function redraw(uri: string, edge: number, base64: boolean) {
  const first = await ImageManipulator.manipulate(uri, {
    maxWidth: edge,
    maxHeight: edge,
  }).renderAsync();
  const tooLong = Math.max(first.width, first.height) > edge;
  const image = tooLong
    ? await ImageManipulator.manipulate(first)
        .resize(first.width >= first.height ? { width: edge } : { height: edge })
        .renderAsync()
    : first;
  try {
    return await image.saveAsync({ format: SaveFormat.JPEG, compress: QUALITY, base64 });
  } finally {
    first.release();
    if (image !== first) image.release();
  }
}

export type Taken = Picture | 'cancelled' | 'refused' | 'failed';
const OPTIONS: Picker.ImagePickerOptions = { mediaTypes: ['images'], exif: false, quality: 1 };

/** Asks the camera or the photo library for one picture and puts a copy into the album. */
export async function takePicture(from: 'camera' | 'library', edge: number): Promise<Taken> {
  let source: string | null = null;
  let copy: string | null = null;
  try {
    if (from === 'camera' && !(await Picker.requestCameraPermissionsAsync()).granted)
      return 'refused';
    const result =
      from === 'camera'
        ? await Picker.launchCameraAsync(OPTIONS)
        : await Picker.launchImageLibraryAsync(OPTIONS);
    const asset = result.canceled ? undefined : result.assets[0];
    if (asset === undefined) return 'cancelled';
    source = asset.uri;
    const made = await redraw(source, edge, false);
    copy = made.uri;
    const file = `${freshId().toLowerCase()}.jpg`;
    albumReady();
    await new File(copy).move(inAlbum(file));
    return inAlbum(file).size > 0 ? { file, w: made.width, h: made.height } : 'failed';
  } catch {
    return 'failed';
  } finally {
    if (source !== null) forget(source);
    if (copy !== null) forget(copy);
  }
}

/** A picture as a data address, for a page that cannot open files of the app. Null when the file is gone. */
export async function dataAddress(picture: Picture): Promise<string | null> {
  if (!isThere(picture)) return null;
  try {
    const { uri, base64 } = await redraw(addressOf(picture), PAPER_EDGE, true);
    forget(uri);
    return base64 === undefined ? null : `data:image/jpeg;base64,${base64}`;
  } catch {
    return null;
  }
}

export async function bytesOf(files: readonly string[]): Promise<Map<string, Uint8Array>> {
  const all = new Map<string, Uint8Array>();
  for (const file of files) if (inAlbum(file).exists) all.set(file, await inAlbum(file).bytes());
  return all;
}

/** Puts pictures of a backup into the album under new names, so that nothing there is written over. */
export async function adopt(
  pictures: ReadonlyMap<string, Uint8Array>,
): Promise<ReadonlyMap<string, string>> {
  const names = new Map<string, string>();
  albumReady();
  try {
    for (const [old, bytes] of pictures) {
      const file = `${freshId().toLowerCase()}.jpg`;
      names.set(old, file);
      inAlbum(file).create();
      await inAlbum(file).write(bytes);
      if (inAlbum(file).size !== bytes.length) throw new Error('The picture was cut off.');
    }
    return names;
  } catch (e) {
    dropPictures([...names.values()]);
    throw e;
  }
}
export const dropPictures = (files: readonly string[]): void =>
  files.forEach((file) => forget(inAlbum(file).uri));

/** Deletes pictures that no flag, view or card refers to. Only at the start, when no page holds a new one. */
export function sweepAlbum(used: ReadonlySet<string>): void {
  try {
    if (!album().exists) return;
    for (const one of album().list())
      if (one instanceof File && isPictureFile(one.name) && !used.has(one.name)) one.delete();
  } catch {
    // The next start tries again.
  }
}
