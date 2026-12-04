import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getPreference, listAnimals, listEvents, setPreference } from '../data/repository';
import { dateKey, fromDateKey, summarize } from '../domain/roster';

const SOURCE = 'scalerota-feed';
const CHANNEL = 'feeding-day';
const PREF = 'reminders-enabled';
const MAX_PENDING = 48;
const REMIND_HOUR = 9;

export async function remindersEnabled(): Promise<boolean> {
  return (await getPreference(PREF)) === 'true';
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Feeding days',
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
 * Local notifications only: no push token, server or tracking. One reminder on each animal's
 * feeding day, which comes only from the keeper's own interval. Safe to call after every edit.
 */
export async function syncReminders(isPro: boolean, now = new Date()): Promise<number> {
  if (!isPro || !(await remindersEnabled()) || !(await permitted())) {
    await cancelOurs().catch(() => undefined);
    return 0;
  }
  await ensureChannel();
  await cancelOurs();
  const [animals, events] = await Promise.all([listAnimals(), listEvents()]);
  let count = 0;
  for (const s of summarize(animals, events, dateKey(now))) {
    if (!s.nextFeed || count >= MAX_PENDING) continue;
    const fireAt = fromDateKey(s.nextFeed);
    fireAt.setHours(REMIND_HOUR, 0, 0, 0);
    if (fireAt.getTime() <= now.getTime()) continue;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Feeding day: ${s.animal.name}`,
        body: `Your ${s.animal.feedIntervalDays}-day interval since the last feeding entry ends today.`,
        data: { source: SOURCE, animalId: s.animal.id },
      },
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

/** Asks for permission at the point of need. Returns false if the keeper declines. */
export async function enableReminders(isPro: boolean): Promise<boolean> {
  await ensureChannel();
  const allowed = (await permitted()) || (await Notifications.requestPermissionsAsync()).granted;
  if (!allowed) return false;
  await setPreference(PREF, 'true');
  await syncReminders(isPro);
  return true;
}

export async function disableReminders(): Promise<void> {
  await setPreference(PREF, 'false');
  await cancelOurs();
}
