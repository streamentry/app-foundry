import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { Shot } from '../core/hire.ts';
import { shotPath } from '../core/paths.ts';
import { fitLong, LONG_EDGE } from '../core/size.ts';
import { commit, doomedPaths } from './store.ts';

/** The documents folder moves when the app is updated or restored, so only the part after it is ever saved. */
export const pictureFile = (path: string): File => new File(Paths.document, path);
const QUALITY = 0.75;

/** The folder in which the pictures of one hire lie. */
export function folderFor(path: string): Directory {
  const folder = new Directory(Paths.document, path.slice(0, path.lastIndexOf('/')));
  if (!folder.exists) folder.create({ intermediates: true, idempotent: true });
  return folder;
}

export function drop(uri: string): void {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // It lies in the cache, which the phone empties on its own.
  }
}

/** A smaller copy as a JPEG in the cache. Writing it anew also leaves out whatever the camera wrote beside the picture. */
export async function shrink(uri: string, edge: number, base64 = false) {
  const load = { maxWidth: edge, maxHeight: edge };
  const loaded = await ImageManipulator.manipulate(uri, load).renderAsync();
  const smaller = fitLong(loaded.width, loaded.height, edge);
  const ready = smaller
    ? await ImageManipulator.manipulate(loaded).resize(smaller).renderAsync()
    : loaded;
  try {
    return await ready.saveAsync({ format: SaveFormat.JPEG, compress: QUALITY, base64 });
  } finally {
    // Decoded pictures are large, and the next one comes in seconds.
    loaded.release();
    if (ready !== loaded) ready.release();
  }
}

/** Stores what the camera took. The new file is on the list of files to delete until a hire refers to it. */
export async function store(cameraUri: string, hireId: string): Promise<Shot | null> {
  const file = shotPath(hireId, randomUUID());
  if (commit({ doom: [file] }) !== 'saved') {
    drop(cameraUri);
    return null;
  }
  const at = Date.now();
  let small: string | null = null;
  try {
    const { uri, width, height } = await shrink(cameraUri, LONG_EDGE);
    small = uri;
    folderFor(file);
    await new File(uri).move(pictureFile(file));
    const bytes = pictureFile(file).size;
    if (bytes > 0) return { file, at, width, height, bytes };
  } catch {
    // Said by the caller, who knows what the user was doing.
  } finally {
    drop(cameraUri);
    if (small !== null) drop(small);
  }
  purge([file]);
  return null;
}

/** Deletes picture files. One that does not go now stays on the list. */
export function purge(paths: readonly string[]): void {
  const gone = paths.filter((path) => {
    try {
      const file = pictureFile(path);
      if (file.exists) file.delete();
      return true;
    } catch {
      return false;
    }
  });
  if (gone.length > 0) commit({ spare: gone });
}
/** At the start of the app: files that were left over when it was last closed. */
export const retry = (): void => purge(doomedPaths());
