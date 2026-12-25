import { readBook, type Flaw } from './read.ts';
import { readSettings, type Settings } from './settings.ts';
import type { Book } from './types.ts';

export const BACKUP_VERSION = 1;
/** Sixty full recitals stay below this. A film that was picked by mistake does not. */
export const MOST_LETTERS = 8_000_000;

export type BackupFlaw = Flaw | 'too-big' | 'not-json' | 'not-ours' | 'newer' | 'settings';
export type Backup = {
  readonly ok: true;
  readonly book: Book;
  readonly settings: Settings;
  readonly savedAt: string;
};
export type BackupRead = Backup | { readonly ok: false; readonly why: BackupFlaw };

export const writeBackup = (book: Book, settings: Settings, now: Date): string =>
  JSON.stringify({
    app: 'wingcall',
    kind: 'backup',
    version: BACKUP_VERSION,
    savedAt: now.toISOString(),
    settings,
    house: book.house,
    recitals: book.recitals,
  });

/** Reads and changes nothing. What is on the phone is replaced by the caller, after a question. */
export function readBackup(text: string): BackupRead {
  const no = (why: BackupFlaw): BackupRead => ({ ok: false, why });
  if (text.length > MOST_LETTERS) return no('too-big');
  let v: unknown;
  try {
    v = JSON.parse(text.startsWith('\uFEFF') ? text.slice(1) : text);
  } catch {
    return no('not-json');
  }
  if (typeof v !== 'object' || v === null) return no('not-ours');
  const file = v as Record<string, unknown>;
  if (file.app !== 'wingcall' || file.kind !== 'backup') return no('not-ours');
  const { version, savedAt } = file;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) return no('shape');
  if (version > BACKUP_VERSION) return no('newer');
  if (typeof savedAt !== 'string' || Number.isNaN(Date.parse(savedAt))) return no('shape');
  const book = readBook(file.recitals, file.house);
  if (!book.ok) return no(book.why);
  const settings = readSettings(file.settings);
  return settings === null ? no('settings') : { ok: true, book: book.value, settings, savedAt };
}
