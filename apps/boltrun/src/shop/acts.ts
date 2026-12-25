import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { randomUUID } from 'expo-crypto';
import type { BackupRead } from '../core/backup.ts';
import { LIMITS } from '../core/check.ts';
import { dayOf } from '../core/days.ts';
import { INCH, CM, type Ruler } from '../core/grain.ts';
import { moveTo, type Fabric, type Job, type SavedFabric, type Stage } from '../core/job.ts';
import { presetPieces, type PresetKey } from '../core/presets.ts';
import type { Settings } from '../core/settings.ts';
import { TELL } from '../words.ts';
import { replan } from './nudger.ts';
import { review } from './review.ts';
import { now, write, type Change } from './store.ts';

/** Everything the owner can do to the book. Each answers whether it was done; if not, the reason has been said. */
export const newId = (): string => randomUUID();
const today = (): string => dayOf(Date.now());

function did(change: Change): boolean {
  const outcome = write(change);
  if (outcome === 'saved') {
    replan();
    return true;
  }
  const [title, body] = outcome === 'full' ? TELL.full : TELL.refused;
  Alert.alert(title, body);
  return false;
}

const room = (have: number, most: number, [title, body]: readonly [string, string]): boolean => {
  if (have < most) return true;
  Alert.alert(title, body);
  return false;
};

export function keepJob(job: Job): boolean {
  const { jobs } = now();
  const known = jobs.some((j) => j.id === job.id);
  return (known || room(jobs.length, LIMITS.jobs, TELL.tooManyJobs)) && did({ jobs: [job] });
}

/** Changes a job by hand, which is what "last touched" means. */
export function editJob(id: string, patch: Partial<Job>): boolean {
  const job = now().jobs.find((j) => j.id === id);
  return job !== undefined && did({ jobs: [{ ...job, ...patch, touchedOn: today() }] });
}

const plainCloth = (ruler: Ruler): Fabric => ({
  name: '',
  width: ruler === 'inch' ? 54 * INCH : 140 * CM,
  repeatV: 0,
  repeatH: 0,
  motifX: null,
  halfDrop: false,
  oneWay: false,
  mayRailroad: false,
  price: null,
});
/** The id of the new job, or null. */
export function beginJob(name: string, preset: PresetKey | null): string | null {
  const { ruler } = now().settings;
  const inches = ruler === 'inch';
  const id = newId();
  const job: Job = {
    id,
    name,
    note: '',
    ruler,
    fabric: plainCloth(ruler),
    pieces: preset ? presetPieces(preset, ruler, newId) : [],
    welt: { length: 0, strip: inches ? 1.5 * INCH : 4 * CM, bias: true },
    seam: inches ? INCH / 2 : 1.5 * CM,
    waste: 0,
    spareRepeat: true,
    run: 'up',
    stage: 'draft',
    stageOn: today(),
    touchedOn: today(),
    ordered: null,
    finished: false,
    madeAt: Date.now(),
  };
  return keepJob(job) ? id : null;
}

export function duplicate(id: string): string | null {
  const job = now().jobs.find((j) => j.id === id);
  if (!job) return null;
  const copy: Job = {
    ...job,
    id: newId(),
    name: TELL.copyOf(job.name, LIMITS.name),
    pieces: job.pieces.map((p) => ({ ...p, id: newId() })),
    stage: 'draft',
    stageOn: today(),
    touchedOn: today(),
    ordered: null,
    finished: false,
    madeAt: Date.now(),
  };
  return keepJob(copy) ? copy.id : null;
}

export const removeJob = (id: string): boolean => did({ dropJob: id });

export function setStage(id: string, stage: Stage): boolean {
  const job = now().jobs.find((j) => j.id === id);
  const step = job && moveTo(job, stage, today());
  if (!step || !did({ jobs: [step.job] })) return false;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  if (step.completed) review.completed();
  return true;
}

export const onShelf = (name: string): SavedFabric | undefined => {
  const wanted = name.trim().toLowerCase();
  return now().fabrics.find((f) => f.fabric.name.toLowerCase() === wanted);
};
/** A fabric kept under a name that is on the shelf takes the place of the one there; whoever calls this has asked. */
function shelved(fabric: Fabric): SavedFabric | null {
  const same = onShelf(fabric.name);
  if (!same && !room(now().fabrics.length, LIMITS.fabrics, TELL.tooManyFabrics)) return null;
  const id = same?.id ?? newId();
  return { id, savedAt: Date.now(), fabric: { ...fabric, name: fabric.name.trim() } };
}
export function keepFabric(fabric: Fabric): boolean {
  const saved = shelved(fabric);
  return saved !== null && did({ fabrics: [saved] });
}
/** Gives a job its cloth, and puts it on the shelf in the same breath if asked to. */
export function layCloth(id: string, fabric: Fabric, keep: boolean): boolean {
  const job = now().jobs.find((j) => j.id === id);
  const saved = keep ? shelved(fabric) : undefined;
  if (!job || saved === null) return false;
  const jobs = [{ ...job, fabric, touchedOn: today() }];
  return did(saved ? { jobs, fabrics: [saved] } : { jobs });
}
export const removeFabric = (id: string): boolean => did({ dropFabric: id });

export function changeSettings(patch: Partial<Settings>): boolean {
  const { settings, settingsLost, memory } = now();
  // Settings that were lost may have had nudges switched off. Only a word about nudges may turn them on again.
  const silent = settingsLost ? { nudges: { order: false, cut: false, measure: false } } : {};
  const awake =
    patch.nudges || patch.hour !== undefined ? { memory: { ...memory, ignored: 0 } } : {};
  return did({ settings: { ...settings, ...silent, ...patch }, ...awake });
}

export const restore = (file: Extract<BackupRead, { ok: true }>): boolean =>
  did({ replace: file.book, settings: file.settings });
export const forgetUnread = (): boolean => did({ forgetUnread: true });
