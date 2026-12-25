import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { randomUUID } from 'expo-crypto';
import type { Backup } from '../logic/backup.ts';
import { dayOf } from '../logic/day.ts';
import { rescale, type Places } from '../logic/money.ts';
import type { Prefs } from '../logic/prefs.ts';
import type { Core, Result, Shop } from '../logic/shop.ts';
import { FAULT_WORDS } from '../logic/words.ts';
import { replan } from '../phone/bell.ts';
import { review } from './review.ts';
import { commit, look } from './store.ts';

export const newId = (): string => randomUUID();

function keep(change: Parameters<typeof commit>[0]): boolean {
  const outcome = commit(change);
  if (outcome === 'saved') return true;
  Alert.alert(
    'Not saved',
    outcome === 'full'
      ? 'The phone could not write it. Free some storage and try again. Nothing has changed.'
      : 'The board is not open. Close the app and open it again.',
  );
  return false;
}

/** The only way to change the board. `task` marks a finished job for the review request. */
export function act(work: (shop: Shop) => Result, weight: 'step' | 'task' = 'step'): boolean {
  const result = work(look().shop);
  if (!result.ok) {
    Alert.alert('Not saved', FAULT_WORDS[result.fault]);
    return false;
  }
  if (!keep({ shop: result.shop })) return false;
  // A phone without a motor misses nothing.
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  if (weight === 'task') review.completed();
  void replan();
  return true;
}

export function changePrefs(patch: Partial<Prefs>): boolean {
  if (!keep({ prefs: { ...look().prefs, ...patch } })) return false;
  void replan();
  return true;
}

/** Digits behind the point. Every figure stays what it says, or nothing changes. False when one would not fit. */
export function changePlaces(places: Places): boolean {
  const { shop, prefs } = look();
  const move = (minor: number): number | null => rescale(minor, prefs.coin.places, places);
  const cores: Core[] = [];
  for (const core of shop.cores) {
    const charge = move(core.charge);
    const amount = core.end?.kind === 'credited' ? move(core.end.amount) : 0;
    if (charge === null || amount === null) return false;
    const end = core.end?.kind === 'credited' ? { ...core.end, amount } : core.end;
    cores.push({ ...core, charge, end });
  }
  const coin = { ...prefs.coin, places };
  return keep({ shop: { ...shop, cores }, prefs: { ...prefs, coin } });
}

/** Board and settings are replaced together or not at all. */
export function takeBackup({ shop, prefs, savedAt }: Backup): boolean {
  if (!keep({ shop, prefs, copiedOn: dayOf(new Date(savedAt)) })) return false;
  void replan();
  return true;
}
