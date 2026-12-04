import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getPreference, loadAll, setPreference } from '../data/repository';
import { dateKey, fromDateKey } from '../domain/rig';
import { summarizeRig } from '../domain/due';

const SOURCE = 'rigatlas-due';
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

interface Pending { readonly title: string; readonly body: string; readonly fireAt: Date; readonly componentId: string }

/**
 * Date intervals only: mileage and hour intervals can't be predicted, so they are shown when the
 * owner updates a meter. Local notifications only: no push token, server or tracking.
 */
export async function syncReminders(isPro: boolean, now = new Date()): Promise<number> {
  if (!isPro || !(await remindersEnabled()) || !(await permitted())) {
    await cancelOurs().catch(() => undefined);
    return 0;
  }
  await ensureChannel();
  await cancelOurs();
  const all = await loadAll();
  const today = dateKey(now);
  const pending: Pending[] = [];
  for (const rig of all.rigs) {
    for (const s of summarizeRig(rig, all.components, all.entries, all.readings, today)) {
      const time = s.lines.find((l) => l.dimension === 'time');
      if (!time || typeof time.dueAt !== 'string') continue;
      for (const lead of LEAD_DAYS) {
        const fireAt = fromDateKey(time.dueAt);
        fireAt.setDate(fireAt.getDate() - lead);
        fireAt.setHours(REMIND_HOUR, 0, 0, 0);
        if (fireAt.getTime() <= now.getTime()) continue;
        pending.push({
          title: lead === 0 ? `${s.component.name} is due today` : `${s.component.name} is due in a week`,
          body: `${rig.name} · due ${time.dueAt} by your interval. Log the service in RigAtlas when it's done.`,
          fireAt,
          componentId: s.component.id,
        });
      }
    }
  }
  const soonest = [...pending].sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime()).slice(0, MAX_PENDING);
  for (const n of soonest) {
    await Notifications.scheduleNotificationAsync({
      content: { title: n.title, body: n.body, data: { source: SOURCE, componentId: n.componentId } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: n.fireAt,
        ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
      },
    });
  }
  return soonest.length;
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
