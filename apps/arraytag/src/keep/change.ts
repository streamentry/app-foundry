import { Alert } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { moduleAt } from '../model/board.ts';
import { noteSpot, type Outcome, type Refusal } from '../model/job.ts';
import type { Prefs } from '../model/prefs.ts';
import type { Job } from '../model/types.ts';
import { REFUSED } from '../model/words.ts';
import { sweep } from '../phone/files.ts';
import { planAgain } from '../phone/nudges.ts';
import { deleteJob, replaceAll, saveJob, savePrefs, store } from './roofs.ts';

export const freshId = (): string => randomUUID();

export const refuse = (why: Refusal): false => {
  Alert.alert('That did not work', REFUSED[why]);
  return false;
};

/** After every write: the nudges follow, or the phone's refusal is said. */
function kept(written: boolean): boolean {
  if (written) planAgain();
  else Alert.alert('Not saved', 'The phone refused to write. Free some storage, then try again.');
  return written;
}

/** The one way to change a job. */
export function change(id: string, work: (job: Job, now: number) => Outcome): boolean {
  const job = store().jobs.find((j) => j.id === id);
  if (job === undefined) return refuse('gone');
  const done = work(job, Date.now());
  if (!done.ok) return refuse(done.why);
  return done.job === job || kept(saveJob(done.job));
}

/** Keeps what was typed when a page is left. By then nobody can answer, so a module that is gone is no message. */
export function keepNote(id: string, at: string, text: string): boolean {
  const job = store().jobs.find((j) => j.id === id);
  const here = job === undefined ? null : moduleAt(job, at);
  if (here === null) return false;
  const note = text.trim();
  if (note === here.spot.note) return true;
  return change(id, (j, now) => noteSpot(j, here.face.id, here.place, note, now));
}

export const addJob = (job: Job): boolean => kept(saveJob(job));
export const dropJob = (id: string): boolean => kept(deleteJob(id));
export const changePrefs = (patch: Partial<Prefs>): boolean =>
  kept(savePrefs({ ...store().prefs, ...patch }));

export function restore(jobs: readonly Job[], prefs: Prefs, madeAt: number): boolean {
  if (!kept(replaceAll(jobs, prefs, { ...store().memory, copiedAt: Math.min(madeAt, Date.now()) })))
    return false;
  sweep();
  return true;
}
