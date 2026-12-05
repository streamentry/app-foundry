import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getPreference, listAircraft, listItems, setPreference } from '../data/repository';
import { dateKey, fromDateKey, planReminders } from '../domain';

const SOURCE = 'taillog';
const CHANNEL = 'due-soon';
const PREF = 'reminders-enabled';
/** iOS keeps at most 64 pending local notifications per app; stay well under. */
const MAX_PENDING = 48;
const REMIND_HOUR = 9;

export async function remindersEnabled(): Promise<boolean> {
  return (await getPreference(PREF)) === 'true';
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Maintenance due soon',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

async function cancelOurs(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.content.data?.source === SOURCE)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

async function permitted(): Promise<boolean> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

/**
 * Local notifications only: no push token, server or tracking. Safe to call after every edit; it rebuilds
 * the pending list from current records. Does nothing (and clears ours) when reminders are off or denied.
 */
export async function syncReminders(now = new Date()): Promise<number> {
  if (!(await remindersEnabled()) || !(await permitted())) {
    await cancelOurs().catch(() => undefined);
    return 0;
  }
  await ensureChannel();
  await cancelOurs();
  const [aircraft, items] = await Promise.all([listAircraft(), listItems()]);
  let count = 0;
  for (const r of planReminders(aircraft, items, dateKey(now))) {
    if (count >= MAX_PENDING) break;
    const fireAt = fromDateKey(r.on);
    fireAt.setHours(REMIND_HOUR, 0, 0, 0);
    if (fireAt.getTime() <= now.getTime()) continue;
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body, data: { source: SOURCE, itemId: r.itemId, kind: r.key } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireAt,
        ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
      },
    });
    count++;
  }
  return count;
}

/** Asks for permission at the point of need. Returns false if the owner declines; the app keeps working. */
export async function enableReminders(): Promise<boolean> {
  await ensureChannel();
  const allowed = (await permitted()) || (await Notifications.requestPermissionsAsync()).granted;
  if (!allowed) return false;
  await setPreference(PREF, 'true');
  await syncReminders();
  return true;
}

export async function disableReminders(): Promise<void> {
  await setPreference(PREF, 'false');
  await cancelOurs();
}
