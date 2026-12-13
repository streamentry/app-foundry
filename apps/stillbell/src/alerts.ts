import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL = 'session-end';

/** Asks for notification permission (only when the user turns on the lock alert). */
export async function requestAlertPermission(): Promise<boolean> {
  try {
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    if (!cur.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch { return false; }
}

/** Schedules one local notification for when the sit ends, so a locked screen still gets a chime. Returns its id. */
export async function scheduleEndAlert(secondsFromNow: number): Promise<string | null> {
  try {
    if (!(await Notifications.getPermissionsAsync()).granted || secondsFromNow < 1) return null;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Session end', importance: Notifications.AndroidImportance.HIGH });
    }
    return await Notifications.scheduleNotificationAsync({
      content: { title: 'Stillbell', body: 'Your sit is complete.', sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(Date.now() + Math.ceil(secondsFromNow) * 1000), ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}) },
    });
  } catch { return null; }
}

export async function cancelEndAlert(id: string | null): Promise<void> {
  if (!id) return;
  try { await Notifications.cancelScheduledNotificationAsync(id); } catch { /* already fired */ }
}
