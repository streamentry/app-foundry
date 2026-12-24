import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { randomUUID } from 'expo-crypto';
import type { BackupRead } from '../domain/backup.ts';
import { dayOf } from '../domain/days.ts';
import { heldInFull, projectFinished } from '../domain/milestone.ts';
import { isSampleId, ownPart, sampleStash } from '../domain/sample.ts';
import type { Settings } from '../domain/settings.ts';
import type { Result } from '../domain/stash.ts';
import type { Stash } from '../domain/types.ts';
import { sweepCopies } from '../services/copies.ts';
import { planAgain } from '../services/nudger.ts';
import { ALERT, FAULTS } from '../strings.ts';
import { review } from './review.ts';
import { current, save, type Change } from './keep.ts';

export const newId = (): string => randomUUID();

function keep(change: Change): boolean {
  const outcome = save(change);
  if (outcome === 'saved') return true;
  Alert.alert(ALERT.notSaved, outcome === 'full' ? ALERT.full : ALERT.tooMuch);
  return false;
}

/** One success haptic when something the owner did has been saved. */
function felt(): void {
  // A phone without a motor misses nothing.
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}

/** What a change was about: its project is marked as touched today, and a finished need or project counts as a task. */
type About = { readonly projectId?: string; readonly needId?: string };

function touched(stash: Stash, projectId: string | undefined): Stash {
  if (projectId === undefined) return stash;
  const touchedOn = dayOf(new Date());
  return {
    ...stash,
    projects: stash.projects.map((p) => (p.id === projectId ? { ...p, touchedOn } : p)),
  };
}

/** The one way to change the stash. A refusal is said in words and changes nothing. */
export function change(work: (stash: Stash) => Result | Stash, about: About = {}): boolean {
  const { stash: before } = current();
  const done = work(before);
  if ('ok' in done && !done.ok) {
    Alert.alert(ALERT.notSaved, FAULTS[done.fault]);
    return false;
  }
  const after = touched('ok' in done ? done.stash : done, about.projectId);
  if (!keep({ stash: after })) return false;
  felt();
  planAgain();
  const finished =
    (about.needId !== undefined && heldInFull(before, after, about.needId)) ||
    (about.projectId !== undefined && projectFinished(before, after, about.projectId));
  if (finished && !isSampleId(about.projectId ?? '')) review.completed();
  return true;
}

export function changeSettings(patch: Partial<Settings>): boolean {
  if (!keep({ settings: { ...current().settings, ...patch } })) return false;
  planAgain();
  return true;
}

/** Stash and settings are replaced together or not at all. */
export function takeBackup(file: Extract<BackupRead, { ok: true }>): boolean {
  const copiedOn = dayOf(new Date(file.savedAt));
  if (!keep({ stash: file.stash, settings: file.settings, copiedOn })) return false;
  sweepCopies();
  felt();
  planAgain();
  return true;
}

/** Only onto an empty shelf, so that made-up yarn never mixes with real yarn. */
export function loadSample(): boolean {
  const { stash } = current();
  if (stash.yarns.length > 0 || stash.projects.length > 0) return false;
  if (!keep({ stash: sampleStash(dayOf(new Date())) })) return false;
  planAgain();
  return true;
}

/** Takes the made-up rows out and leaves everything else. */
export function clearSample(): boolean {
  const { stash, sample } = current();
  if (!sample || !keep({ stash: ownPart(stash, newId) })) return false;
  planAgain();
  return true;
}

/** A backup was handed over. Where it went, and whether it arrived, the phone does not say. */
export const noteCopied = (): boolean => keep({ copiedOn: dayOf(new Date()) });
