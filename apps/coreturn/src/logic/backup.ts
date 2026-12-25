import { inspect } from './inspect.ts';
import { readPrefs, type Prefs } from './prefs.ts';
import type { Shop } from './shop.ts';

const APP = 'coreturn';
const FORMAT = 1;
/** Room for the most cores the app takes, each with long texts, and a wall against files that are something else. */
export const MOST_LETTERS = 12_000_000;

export type BackupTrouble = 'not-a-backup' | 'damaged' | 'newer' | 'too-big';
export type Backup = {
  readonly ok: true;
  readonly shop: Shop;
  readonly prefs: Prefs;
  readonly savedAt: number;
};
export type BackupRead = Backup | { readonly ok: false; readonly why: BackupTrouble };

export const writeBackup = (shop: Shop, prefs: Prefs, savedAt: number): string =>
  JSON.stringify({ app: APP, format: FORMAT, savedAt, prefs, ...shop }, null, 1);

/** Every record is sound or the file is refused as a whole. Half a backup would look like a complete one. */
export function readBackup(text: string): BackupRead {
  const no = (why: BackupTrouble): BackupRead => ({ ok: false, why });
  if (text.length > MOST_LETTERS) return no('too-big');
  let doc: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(text);
    doc = { ...(typeof parsed === 'object' ? parsed : null) };
  } catch {
    return no('not-a-backup');
  }
  if (doc.app !== APP) return no('not-a-backup');
  if (typeof doc.format === 'number' && doc.format > FORMAT) return no('newer');
  const { suppliers, cores, savedAt } = doc;
  const prefs = readPrefs(doc.prefs);
  if (doc.format !== FORMAT || !Array.isArray(suppliers) || !Array.isArray(cores))
    return no('damaged');
  if (prefs === null || typeof savedAt !== 'number' || !Number.isSafeInteger(savedAt))
    return no('damaged');
  const { shop, bad } = inspect(suppliers, cores);
  return bad > 0 ? no('damaged') : { ok: true, shop, prefs, savedAt };
}
