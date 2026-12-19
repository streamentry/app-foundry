import { Platform, Share } from 'react-native';
import * as N from 'expo-notifications';
import * as H from 'expo-haptics';
import S from 'expo-sqlite/kv-store';
export { useKeepAwake } from 'expo-keep-awake';
export const environment: string = 'mobile';
export const read = () => S.getItemSync('v1');
export const write = (s: string) => S.setItemSync('v1', s);
export const exportData = async (s: string) => {
  await Share.share({ message: s });
};
export const finish = () => void H.selectionAsync().catch(() => undefined);
const channel = 'local-reminder';
N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});
export async function allow() {
  if (Platform.OS === 'android')
    await N.setNotificationChannelAsync(channel, {
      name: 'Quiet reminders',
      importance: N.AndroidImportance.DEFAULT,
      sound: null,
      enableVibrate: false,
    });
  const v = await N.getPermissionsAsync();
  return (
    v.granted ||
    (v.canAskAgain &&
      (
        await N.requestPermissionsAsync({
          ios: { allowAlert: true, allowSound: false, allowBadge: false },
        })
      ).granted)
  );
}
let queue = Promise.resolve();
export function alertAt(time: number, body: string, daily = false) {
  const task = queue.then(async () => {
    await N.cancelAllScheduledNotificationsAsync();
    if (!time) return;
    if (!(await N.getPermissionsAsync()).granted)
      throw Error('Allow notifications in Settings first.');
    if (!daily && time <= Date.now()) return;
    await N.scheduleNotificationAsync({
      content: { title: 'ChairFlow', body, sound: false },
      trigger: daily
        ? {
            type: N.SchedulableTriggerInputTypes.DAILY,
            hour: new Date(time).getHours(),
            minute: 0,
            channelId: channel,
          }
        : { type: N.SchedulableTriggerInputTypes.DATE, date: new Date(time), channelId: channel },
    });
  });
  queue = task.catch(() => undefined);
  return task;
}
