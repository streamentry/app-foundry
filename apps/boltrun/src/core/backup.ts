import { distinct, LIMITS, readJob, readSaved } from './check.ts';
import type { Book } from './job.ts';
import { readSettings, type Settings } from './settings.ts';

export const BACKUP_FORMAT = 1;
/** The fullest book there can be stays below this; a video picked by mistake does not. */
export const MOST_BYTES = 16_000_000;

export type Refusal = 'too-big' | 'not-json' | 'not-ours' | 'newer' | 'damaged';
export type BackupRead =
  | { readonly ok: true; readonly book: Book; readonly settings: Settings; readonly madeAt: string }
  | { readonly ok: false; readonly why: Refusal };

export const writeBackup = ({ jobs, fabrics }: Book, settings: Settings, now: Date): string =>
  JSON.stringify({
    app: 'boltrun',
    format: BACKUP_FORMAT,
    madeAt: now.toISOString(),
    settings,
    fabrics,
    jobs,
  });

const every = <T>(list: unknown, most: number, read: (v: unknown) => T | null): T[] | null => {
  if (!Array.isArray(list) || list.length > most) return null;
  const good = list.map(read).filter((x) => x !== null);
  return good.length === list.length ? good : null;
};

/** Looks and touches nothing. Whoever calls it may replace the book only after a full yes. */
export function readBackup(text: string): BackupRead {
  const no = (why: Refusal): BackupRead => ({ ok: false, why });
  if (text.length > MOST_BYTES) return no('too-big');
  let file: unknown;
  try {
    file = JSON.parse(text.startsWith('\uFEFF') ? text.slice(1) : text);
  } catch {
    return no('not-json');
  }
  if (typeof file !== 'object' || file === null || !('app' in file) || file.app !== 'boltrun')
    return no('not-ours');
  const {
    format,
    madeAt,
    settings: raw,
    jobs,
    fabrics,
  } = file as Readonly<Record<string, unknown>>;
  if (Number.isInteger(format) && Number(format) > BACKUP_FORMAT) return no('newer');
  if (format !== BACKUP_FORMAT || typeof madeAt !== 'string') return no('damaged');
  if (!/^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(madeAt) || Number.isNaN(Date.parse(madeAt)))
    return no('damaged');
  const settings = readSettings(raw);
  const goodJobs = every(jobs, LIMITS.jobs, readJob);
  const goodFabrics = every(fabrics, LIMITS.fabrics, readSaved);
  if (!settings || !goodJobs || !goodFabrics) return no('damaged');
  if (!distinct(goodJobs) || !distinct(goodFabrics)) return no('damaged');
  return { ok: true, book: { jobs: goodJobs, fabrics: goodFabrics }, settings, madeAt };
}
