import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { isAvailableAsync, shareAsync, type SharingOptions } from 'expo-sharing';

/** Files on their way out lie in one folder of the cache. */
const tray = (): Directory => new Directory(Paths.cache, 'on-the-way-out');

export function clearTray(): void {
  try {
    const old = tray();
    if (old.exists) old.delete();
  } catch {
    // The phone empties its cache on its own.
  }
}
export function newFile(name: string): File {
  clearTray();
  tray().create({ intermediates: true, idempotent: true });
  return new File(tray(), name);
}
/** Opens the share sheet. The phone does not say what became of the file, so true only means that the sheet opened. */
export async function handOver(file: File, options: SharingOptions): Promise<boolean> {
  if (!(await isAvailableAsync())) return false;
  await shareAsync(file.uri, options);
  // On Android the other app may still be reading; there the file goes with the next one or the next start.
  if (Platform.OS === 'ios') clearTray();
  return true;
}
/** A name that every file system and mail program takes. */
export const fileName = (words: string, ending: string): string => {
  const plain = words
    .replace(/[^\p{L}\p{N} .-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[. ]+/, '')
    .trim();
  return `${plain.slice(0, 60).trim() || 'Hireshot'}.${ending}`;
};
