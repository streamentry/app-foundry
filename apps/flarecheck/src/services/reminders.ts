import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getPreference, setPreference } from '../data/repository';
import { dateKey, fromDateKey } from '../domain/dates.ts';
import { planReminders } from '../domain/reminders.ts';
import type { InspectionHead, Site } from '../domain/types.ts';

const SOURCE = 'flarecheck';
const CHANNEL = 'inspection-due';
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
    name: 'Inspections coming due',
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
 * Local notifications only: no push token, server or tracking. Safe to call after every change.
 * Does nothing (and clears ours) when reminders are off or the system permission is not granted.
 */
export async function syncReminders(sites: readonly Site[], inspections: readonly InspectionHead[], now = new Date()): Promise<number> {
  if (!(await remindersEnabled()) || !(await permitted())) {
    await cancelOurs().catch(() => undefined);
    return 0;
  }
  await ensureChannel();
  await cancelOurs();
  let count = 0;
  for (const r of planReminders(sites, inspections, dateKey(now))) {
    if (count >= MAX_PENDING) break;
    const fireAt = fromDateKey(r.on);
    fireAt.setHours(REMIND_HOUR, 0, 0, 0);
    if (fireAt.getTime() <= now.getTime()) continue;
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body, data: { source: SOURCE, siteId: r.siteId, kind: r.key } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireAt,
        ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
      },
    });
    count += 1;
  }
  return count;
}

/** Asks for permission only now, when the owner turns reminders on. Returns false if they decline. */
export async function enableReminders(sites: readonly Site[], inspections: readonly InspectionHead[]): Promise<boolean> {
  await ensureChannel();
  const allowed = (await permitted()) || (await Notifications.requestPermissionsAsync()).granted;
  if (!allowed) return false;
  await setPreference(PREF, 'true');
  await syncReminders(sites, inspections);
  return true;
}

export async function disableReminders(): Promise<void> {
  await setPreference(PREF, 'false');
  await cancelOurs();
}
