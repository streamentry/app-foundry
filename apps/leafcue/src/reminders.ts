import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { addDays, dayKey } from './dates.ts';
import { planReminders, type Plant } from './domain';

const SOURCE = 'leafcue';
const CHANNEL = 'watering';

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Watering reminders', importance: Notifications.AndroidImportance.DEFAULT });
}

async function cancelOurs(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled.filter((n) => n.content.data?.source === SOURCE).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

export async function permitted(): Promise<boolean> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

/**
 * Reschedules every reminder from the current plants. Local notifications only: no push token, server or
 * tracking. Safe to call after every change; with reminders off (or permission lost) it just clears ours.
 */
export async function syncReminders(plants: readonly Plant[], enabled: boolean, hour: number, now = new Date()): Promise<number> {
  if (!enabled || !(await permitted())) {
    await cancelOurs().catch(() => undefined);
    return 0;
  }
  await ensureChannel();
  await cancelOurs();
  let count = 0;
  for (const r of planReminders(plants, dayKey(now))) {
    const [y, m, d] = r.on.split('-').map(Number) as [number, number, number];
    const at = new Date(y, m - 1, d, hour, 0, 0, 0);
    if (at.getTime() <= now.getTime()) {
      // Today's hour already passed: still-due plants get tomorrow's reminder instead of none.
      const next = addDays(r.on, 1).split('-').map(Number) as [number, number, number];
      at.setFullYear(next[0], next[1] - 1, next[2]);
    }
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body, data: { source: SOURCE, plantId: r.plantId } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}) },
    });
    count++;
  }
  return count;
}

/** Asks for permission at the point of need. Returns false when declined; the app keeps working without reminders. */
export async function requestReminderPermission(): Promise<boolean> {
  await ensureChannel();
  return (await permitted()) || (await Notifications.requestPermissionsAsync()).granted;
}
