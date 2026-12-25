import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { randomUUID } from 'expo-crypto';
import type { BackupRead } from '../core/backup.ts';
import { LIMITS } from '../core/check.ts';
import { dayOf } from '../core/days.ts';
import { INCH, CM, type Ruler } from '../core/grain.ts';
import { moveTo, type Fabric, type Job, type Stage } from '../core/job.ts';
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

/** A fabric saved under a name it already has takes the place of the old one. */
export function keepFabric(fabric: Fabric): boolean {
  const { fabrics } = now();
  const name = fabric.name.trim();
  const same = fabrics.find((f) => f.fabric.name.toLowerCase() === name.toLowerCase());
  if (!same && !room(fabrics.length, LIMITS.fabrics, TELL.tooManyFabrics)) return false;
  return did({
    fabrics: [{ id: same?.id ?? newId(), savedAt: Date.now(), fabric: { ...fabric, name } }],
  });
}
export const removeFabric = (id: string): boolean => did({ dropFabric: id });

export function changeSettings(patch: Partial<Settings>): boolean {
  const { settings, memory } = now();
  const awake =
    patch.nudges || patch.hour !== undefined ? { memory: { ...memory, ignored: 0 } } : {};
  return did({ settings: { ...settings, ...patch }, ...awake });
}

export const restore = (file: Extract<BackupRead, { ok: true }>): boolean =>
  did({ replace: file.book, settings: file.settings });
export const forgetUnread = (): boolean => did({ forgetUnread: true });
