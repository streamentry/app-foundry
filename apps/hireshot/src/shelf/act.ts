import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { randomUUID } from 'expo-crypto';
import type { Hire, Result, Side } from '../core/hire.ts';
import { shoot } from '../core/hire.ts';
import { filesOf } from '../core/pairs.ts';
import type { Settings } from '../core/settings.ts';
import { FAULT_WORDS } from '../core/words.ts';
import { replan } from '../device/bell.ts';
import { purge, store } from './pictures.ts';
import { review } from './review.ts';
import { commit, look, type Change } from './store.ts';

export const newId = (): string => randomUUID();
const quiet = (): undefined => undefined;

const OUTCOME_WORDS = {
  full: 'The phone could not write it. Free some storage and try again. Nothing has changed.',
  closed: 'The saved hires are not open. Close the app and open it again.',
  unsound: 'Something here cannot be stored. Check the dates and try again. Nothing has changed.',
} as const;
function save(change: Change): boolean {
  const outcome = commit(change);
  if (outcome === 'saved') return true;
  Alert.alert('Not saved', OUTCOME_WORDS[outcome]);
  return false;
}

function finish(result: Result, spare: readonly string[] = []): boolean {
  if (!result.ok) {
    Alert.alert('Not saved', FAULT_WORDS[result.fault]);
    return false;
  }
  if (!save({ put: [result.hire], doom: result.drop, spare })) return false;
  purge(result.drop);
  if (result.task) {
    review.completed();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(quiet);
  }
  void replan();
  return true;
}

export const find = (id: string): Hire | undefined => look().hires.find((h) => h.id === id);
/** A new hire. */
export const add = (result: Result): boolean => finish(result);
/** The only way to change a hire: a step of `core/hire.ts` on what is saved now. */
export function work(id: string, step: (hire: Hire) => Result): boolean {
  const hire = find(id);
  return hire !== undefined && finish(step(hire));
}

/** Takes in one picture from the camera. The hire may have changed, or gone, while it was being made smaller. */
export async function take(id: string, side: Side, viewId: string, uri: string): Promise<boolean> {
  const shot = await store(uri, id);
  if (shot === null || shot.file === null) {
    Alert.alert('Picture not saved', 'Free some storage on this phone, then take it again.');
    return false;
  }
  const hire = find(id);
  const kept = hire !== undefined && finish(shoot(hire, side, viewId, shot), [shot.file]);
  if (kept) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(quiet);
  else purge([shot.file]);
  return kept;
}

export function forget(id: string): boolean {
  const hire = find(id);
  if (hire === undefined) return false;
  const files = filesOf(hire);
  if (!save({ remove: [id], doom: files })) return false;
  purge(files);
  void replan();
  return true;
}

export function changeSettings(patch: Partial<Settings>): boolean {
  if (!save({ settings: { ...look().settings, ...patch } })) return false;
  void replan();
  return true;
}
