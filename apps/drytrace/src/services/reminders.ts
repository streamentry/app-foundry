import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { DEFAULT_REMINDER, formatReminderTime, parseReminderTime, type ReminderTime } from '../domain/reminder';
import { getPreference, setPreference } from '../data/repository';

const SOURCE = 'drytrace';
const CHANNEL = 'daily-readings';
const PREF_ON = 'reminder-enabled';
const PREF_TIME = 'reminder-time';

export async function remindersEnabled(): Promise<boolean> {
  return (await getPreference(PREF_ON)) === 'true';
}

export async function reminderTime(): Promise<ReminderTime> {
  const stored = await getPreference(PREF_TIME);
  return parseReminderTime(stored ?? '') ?? parseReminderTime(DEFAULT_REMINDER) ?? { hour: 17, minute: 0 };
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Daily reading reminder',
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
 * Keeps one repeating local notification in step with the setting: on only while the reminder is switched on,
 * permission is granted and at least one job is active. Local only: no push token, server or tracking.
 * Safe to call after every change; it does nothing visible if permission was denied.
 */
export async function syncReminders(hasActiveJob: boolean): Promise<boolean> {
  if (!hasActiveJob || !(await remindersEnabled()) || !(await permitted())) {
    await cancelOurs().catch(() => undefined);
    return false;
  }
  const { hour, minute } = await reminderTime();
  await ensureChannel();
  await cancelOurs();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Daily moisture readings',
      body: 'Time to read your active jobs. Open DryTrace to log today\'s points.',
      data: { source: SOURCE },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
    },
  });
  return true;
}

/** Asks for permission at the point of need. Returns false if the user declines; the app keeps working. */
export async function enableReminders(hasActiveJob: boolean): Promise<boolean> {
  await ensureChannel();
  const allowed = (await permitted()) || (await Notifications.requestPermissionsAsync()).granted;
  if (!allowed) return false;
  await setPreference(PREF_ON, 'true');
  await syncReminders(hasActiveJob);
  return true;
}

export async function disableReminders(): Promise<void> {
  await setPreference(PREF_ON, 'false');
  await cancelOurs();
}

export async function setReminderTime(time: ReminderTime, hasActiveJob: boolean): Promise<void> {
  await setPreference(PREF_TIME, formatReminderTime(time));
  await syncReminders(hasActiveJob);
}
