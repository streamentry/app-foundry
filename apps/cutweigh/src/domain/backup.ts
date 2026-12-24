import { checkTests, isRecord, type BookFlaw } from './check.ts';
import { readSettings, type Settings } from './settings.ts';
import type { Test } from './types.ts';

const VERSION = 1;
/** The fullest book there can be, in a script with three bytes a letter, is 38 MB (tests/second.test.mjs). */
export const MOST_BYTES = 48_000_000;

export type Refusal = BookFlaw | 'too-big' | 'not-json' | 'not-ours' | 'newer' | 'settings';
export type Backup = {
  readonly ok: true;
  readonly tests: readonly Test[];
  readonly settings: Settings;
  readonly savedAt: string;
};
export type BackupRead = Backup | { readonly ok: false; readonly why: Refusal };

export const writeBackup = (tests: readonly Test[], settings: Settings, now: Date): string =>
  JSON.stringify({
    app: 'cutweigh',
    kind: 'backup',
    version: VERSION,
    savedAt: now.toISOString(),
    settings,
    tests,
  });

const refuse = (why: Refusal): BackupRead => ({ ok: false, why });

/** Looks at every part of the file and changes nothing. Only a whole and correct file comes back as `ok`. */
export function readBackup(text: string): BackupRead {
  if (text.length > MOST_BYTES) return refuse('too-big');
  let file: unknown;
  try {
    file = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return refuse('not-json');
  }
  if (!isRecord(file) || file.app !== 'cutweigh' || file.kind !== 'backup')
    return refuse('not-ours');
  const { version, savedAt } = file;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1)
    return refuse('shape');
  if (version > VERSION) return refuse('newer');
  if (typeof savedAt !== 'string' || Number.isNaN(Date.parse(savedAt))) return refuse('shape');
  const settings = readSettings(file.settings);
  if (settings === null) return refuse('settings');
  const checked = checkTests(file.tests);
  return checked.ok ? { ok: true, tests: checked.tests, settings, savedAt } : refuse(checked.why);
}
