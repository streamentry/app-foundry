import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { picturesOf, withPictures, type Opened } from '../keep/backup.ts';
import { now, save } from '../keep/store.ts';
import type { Settings } from '../settings.ts';
import { Refusal } from '../yard/change.ts';
import { REFUSED } from '../yard/say.ts';
import type { Yard } from '../yard/types.ts';
import { nudgeSettingsTouched, replan } from './bell.ts';
import { adopt, dropPictures, sweepAlbum } from './pictures.ts';

const quiet = (work: Promise<void>): void => void work.catch(() => undefined);
/** A flag went in. */
export const tickHand = (): void => quiet(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
/** A walk or a repair is finished. */
export const nodHand = (): void =>
  quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));

export const sayFull = (): void =>
  Alert.alert('Not saved', 'The phone could not store it. Make some room and try again.');

/** The one way to change the yard: refuse, save, then plan nudges anew. False when nothing changed. */
export function change(next: (yard: Yard) => Yard): boolean {
  let yard: Yard;
  try {
    yard = next(now().yard);
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    Alert.alert('Not saved', REFUSED[e.code]);
    return false;
  }
  if (!save({ yard })) {
    sayFull();
    return false;
  }
  replan();
  return true;
}

export function changeSettings(patch: Partial<Settings>): boolean {
  if (!save({ settings: { ...now().settings, ...patch } })) {
    sayFull();
    return false;
  }
  if (patch.nudges !== undefined || patch.hour !== undefined) nudgeSettingsTouched();
  return true;
}

/**
 * Puts a checked backup in the place of the yard. The pictures are stored first and under new names; only when all of
 * them are there is the yard replaced, in one step. Until then the old yard is untouched.
 */
export async function restore(backup: Opened): Promise<boolean> {
  let names: ReadonlyMap<string, string>;
  try {
    names = await adopt(backup.pictures);
  } catch {
    return false;
  }
  const yard = withPictures(backup.yard, (file) => names.get(file) ?? null);
  if (!save({ yard, settings: backup.settings }, true)) {
    dropPictures([...names.values()]);
    return false;
  }
  tidyAlbum();
  replan();
  return true;
}

/** Unused pictures go, unless a damaged yard was laid aside that may still need them. */
export function tidyAlbum(): void {
  const { state, laidAside, yard } = now();
  if (state === 'open' && !laidAside) sweepAlbum(new Set(picturesOf(yard)));
}
