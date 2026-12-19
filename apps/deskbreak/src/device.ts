import { Platform } from 'react-native';
import * as N from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import Storage from 'expo-sqlite/kv-store';
import * as StoreReview from 'expo-store-review';
import Constants from 'expo-constants';
import { schedule, type Settings } from './core.ts';
export { useKeepAwake } from 'expo-keep-awake';
export const webPreview = false;
export const read = () => Storage.getItemSync('deskbreak-v1');
export const write = (data: string) => Storage.setItemSync('deskbreak-v1', data);
export const tap = () => {
  void Haptics.selectionAsync().catch(() => undefined);
};
export const success = () => {
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
};
export const appVersion = Constants.expoConfig?.version ?? '0';
/** True only where the platform's native review sheet can be requested (App Store, Play installs). */
export async function reviewAvailable() {
  try {
    return await StoreReview.isAvailableAsync();
  } catch {
    return false;
  }
}
/** Asks once; the system decides whether to show it. Never retried on dismissal or failure. */
export function requestReview() {
  void StoreReview.requestReview().catch(() => undefined);
}
const channel = 'deskbreak-quiet';
N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});
export async function permit() {
  if (Platform.OS === 'android')
    await N.setNotificationChannelAsync(channel, {
      name: 'Quiet desk breaks',
      importance: N.AndroidImportance.DEFAULT,
      enableVibrate: false,
      sound: null,
    });
  const status = await N.getPermissionsAsync();
  return (
    status.granted ||
    (status.canAskAgain &&
      (
        await N.requestPermissionsAsync({
          ios: { allowAlert: true, allowBadge: false, allowSound: false },
        })
      ).granted)
  );
}
let queue: Promise<void> = Promise.resolve();
export function sync(p: Settings) {
  const task = queue.then(async () => {
    // Dedicated application with no other notification sources.
    await N.cancelAllScheduledNotificationsAsync();
    if (!p.enabled) return [];
    if (!(await N.getPermissionsAsync()).granted)
      throw Error('Allow notifications in system settings, or turn reminders off.');
    const times = schedule(p, Date.now());
    try {
      for (const time of times)
        await N.scheduleNotificationAsync({
          identifier: 'desk-' + time,
          content: {
            title: 'A moment away from the screen',
            body: 'Ready for a seated break? Open DeskBreak when it suits you.',
            sound: false,
          },
          trigger: {
            type: N.SchedulableTriggerInputTypes.DATE,
            date: new Date(time),
            channelId: channel,
          },
        });
    } catch {
      await N.cancelAllScheduledNotificationsAsync();
      throw Error('Reminders could not be scheduled. Try again.');
    }
    return times;
  });
  queue = task.then(
    () => undefined,
    () => undefined,
  );
  return task;
}
