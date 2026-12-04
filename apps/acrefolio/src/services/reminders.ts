import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getPreference, listEntries, listSystems, setPreference } from '../data/repository';
import { dateKey, fromDateKey, summarize, SYSTEM_LABELS } from '../domain/property';

const SOURCE = 'acrefolio-due';
const CHANNEL = 'service-due';
const PREF = 'reminders-enabled';
const MAX_PENDING = 48;
const REMIND_HOUR = 9;
/** Remind a week ahead and on the day. */
const LEAD_DAYS = [7, 0] as const;

export async function remindersEnabled(): Promise<boolean> {
  return (await getPreference(PREF)) === 'true';
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Service due dates',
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

/** Local notifications only: no push token, server or tracking. Safe to call after every edit. */
export async function syncReminders(isPro: boolean, now = new Date()): Promise<number> {
  if (!isPro || !(await remindersEnabled()) || !(await permitted())) {
    await cancelOurs().catch(() => undefined);
    return 0;
  }
  await ensureChannel();
  await cancelOurs();
  const [systems, entries] = await Promise.all([listSystems(), listEntries()]);
  const today = dateKey(now);
  let count = 0;
  for (const s of summarize(systems, entries, today)) {
    if (!s.due) continue;
    for (const lead of LEAD_DAYS) {
      if (count >= MAX_PENDING) return count;
      const fireAt = fromDateKey(s.due);
      fireAt.setDate(fireAt.getDate() - lead);
      fireAt.setHours(REMIND_HOUR, 0, 0, 0);
      if (fireAt.getTime() <= now.getTime()) continue;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: lead === 0 ? `${s.system.name} is due today` : `${s.system.name} is due in a week`,
          body: `${SYSTEM_LABELS[s.system.kind]} · due ${s.due}. Log the service in Acrefolio when it's done.`,
          data: { source: SOURCE, systemId: s.system.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: fireAt,
          ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
        },
      });
      count++;
    }
  }
  return count;
}

/** Asks for permission at the point of need. Returns false if the owner declines. */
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
