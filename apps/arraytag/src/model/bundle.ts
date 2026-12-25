import { readPrefs, type Prefs } from './prefs.ts';
import type { Job } from './types.ts';
import { isMoment, readJob, type Flaw } from './valid.ts';

export const FORMAT = 1;
/** Thousands of roofs fit. A video picked by mistake does not. */
export const MOST_BYTES = 50_000_000;

export type BundleFault = Flaw | 'too-big' | 'not-json' | 'not-ours' | 'newer' | 'prefs';
export type Bundle = {
  readonly ok: true;
  readonly jobs: readonly Job[];
  readonly prefs: Prefs;
  readonly madeAt: number;
};
export type BundleRead = Bundle | { readonly ok: false; readonly why: BundleFault };

/** Bytes that a text takes in a UTF-8 file. */
function sizeOf(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i += 1) {
    const unit = text.charCodeAt(i);
    // Half of a pair counts two, so a pair counts the four bytes that it takes.
    bytes += unit < 0x80 ? 1 : unit < 0x800 || (unit >= 0xd800 && unit <= 0xdfff) ? 2 : 3;
  }
  return bytes;
}
/** No text takes more than three bytes for a unit, so most need no counting. */
const fits = (text: string, most: number): boolean =>
  text.length * 3 <= most || sizeOf(text) <= most;

/** What a backup holds. A sample nobody worked on stays out: the app can make it again. */
export const forBackup = (jobs: readonly Job[]): Job[] =>
  jobs.filter((j) => !j.sample || j.changedAt !== j.madeAt);

export function writeBundle(
  jobs: readonly Job[],
  prefs: Prefs,
  now: number,
  most = MOST_BYTES,
): { ok: true; text: string } | { ok: false } {
  const text = JSON.stringify({
    app: 'arraytag',
    what: 'backup',
    format: FORMAT,
    madeAt: now,
    prefs,
    jobs,
  });
  return fits(text, most) ? { ok: true, text } : { ok: false };
}

/** Reads a backup without touching anything. One bad job refuses the file: half a restore is worse than none. */
export function readBundle(file: string): BundleRead {
  const no = (why: BundleFault): BundleRead => ({ ok: false, why });
  if (file.length > MOST_BYTES) return no('too-big');
  let v: unknown;
  try {
    v = JSON.parse(file.replace(/^\uFEFF/, ''));
  } catch {
    return no('not-json');
  }
  if (typeof v !== 'object' || v === null) return no('not-ours');
  const doc = v as Readonly<Record<string, unknown>>;
  if (doc.app !== 'arraytag' || doc.what !== 'backup') return no('not-ours');
  if (typeof doc.format !== 'number' || !Number.isInteger(doc.format) || doc.format < 1)
    return no('shape');
  if (doc.format > FORMAT) return no('newer');
  const { madeAt } = doc;
  if (!isMoment(madeAt) || !Array.isArray(doc.jobs)) return no('shape');
  const prefs = readPrefs(doc.prefs);
  if (prefs === null) return no('prefs');
  const jobs: Job[] = [];
  for (const one of doc.jobs) {
    const read = readJob(one);
    if (!read.ok) return no(read.why);
    jobs.push(read.job);
  }
  if (new Set(jobs.map((j) => j.id)).size !== jobs.length) return no('repeat');
  return { ok: true, jobs, prefs, madeAt };
}
