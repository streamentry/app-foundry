import { checkStash, type Flaw } from './check.ts';
import { readSettings, type Settings } from './settings.ts';
import type { Stash } from './types.ts';

export const BACKUP_VERSION = 1;
/** A stash at every limit is far below this; a photo picked by mistake is not. */
export const MOST_BYTES = 8_000_000;

export type BackupFault = Flaw | 'too-big' | 'not-json' | 'not-ours' | 'newer' | 'settings';
export type BackupRead =
  { ok: true; stash: Stash; settings: Settings; savedAt: string } | { ok: false; why: BackupFault };

export const writeBackup = (stash: Stash, settings: Settings, now: Date): string =>
  JSON.stringify({
    app: 'skeinlot',
    kind: 'backup',
    version: BACKUP_VERSION,
    savedAt: now.toISOString(),
    settings,
    stash,
  });

/** Reads a backup and changes nothing. The caller replaces the stash only after a full `ok`. */
export function readBackup(text: string): BackupRead {
  if (text.length > MOST_BYTES) return { ok: false, why: 'too-big' };
  let v: unknown;
  try {
    v = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return { ok: false, why: 'not-json' };
  }
  if (typeof v !== 'object' || v === null) return { ok: false, why: 'not-ours' };
  const file = v as Record<string, unknown>;
  if (file.app !== 'skeinlot' || file.kind !== 'backup') return { ok: false, why: 'not-ours' };
  const { version, savedAt } = file;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1)
    return { ok: false, why: 'shape' };
  if (version > BACKUP_VERSION) return { ok: false, why: 'newer' };
  if (typeof savedAt !== 'string' || Number.isNaN(Date.parse(savedAt)))
    return { ok: false, why: 'shape' };
  const checked = checkStash(file.stash);
  if (!checked.ok) return checked;
  const settings = readSettings(file.settings);
  if (settings === null) return { ok: false, why: 'settings' };
  return { ok: true, stash: checked.stash, settings, savedAt };
}
