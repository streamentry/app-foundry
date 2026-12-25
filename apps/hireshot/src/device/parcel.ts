import { Platform } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { isAvailableAsync, shareAsync, type SharingOptions } from 'expo-sharing';

/**
 * A file on its way out of the app, or into it. Each one travels in a folder of its own, so a report that is being shared
 * and a backup that is being packed never touch each other.
 */
const ROOT = 'parcels';
const folderOf = (id: string): Directory => new Directory(Paths.cache, ROOT, id);

const remove = (folder: Directory): void => {
  try {
    if (folder.exists) folder.delete();
  } catch {
    // It lies in the cache; the next start of the app or the phone itself clears it.
  }
};
export const newParcel = (): string => {
  const id = randomUUID();
  folderOf(id).create({ intermediates: true, idempotent: true });
  return id;
};
export const inParcel = (id: string, name: string): File => new File(folderOf(id), name);
export const dropParcel = (id: string): void => remove(folderOf(id));
/** At the start of the app nothing is on its way. */
export const dropAllParcels = (): void => remove(new Directory(Paths.cache, ROOT));

/** On Android the other app may still be reading after the share sheet has closed, so its file stays for a while. */
const READING_MS = 10 * 60_000;
let handedOver: readonly { readonly id: string; readonly at: number }[] = [];
function dropRead(): void {
  const old = handedOver.filter((p) => Date.now() - p.at > READING_MS);
  old.forEach((p) => dropParcel(p.id));
  handedOver = handedOver.filter((p) => !old.includes(p));
}

/** Has `fill` make the file, then opens the share sheet. True means that the sheet opened; the phone tells no more. */
export async function send(
  name: string,
  options: SharingOptions,
  fill: (file: File) => Promise<void>,
): Promise<boolean> {
  dropRead();
  let id: string | null = null;
  try {
    id = newParcel();
    const file = inParcel(id, name);
    await fill(file);
    if (await isAvailableAsync()) {
      await shareAsync(file.uri, options);
      if (Platform.OS === 'android') handedOver = [...handedOver, { id, at: Date.now() }];
      else dropParcel(id);
      return true;
    }
  } catch {
    // Said by the caller, who knows what the user wanted.
  }
  if (id !== null) dropParcel(id);
  return false;
}

/** A name that every file system and mail program takes. */
export const fileName = (words: string, ending: string): string => {
  const plain = words.replace(/[^\p{L}\p{N} .-]+/gu, ' ').replace(/\s+/g, ' ');
  const name = plain
    .replace(/^[. ]+/, '')
    .slice(0, 60)
    .trim();
  return `${name || 'Hireshot'}.${ending}`;
};
