import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getPreference, listFindings, listTasks, setPreference } from '../data/repository';
import { dateKey, fromDateKey, summaryFacts } from '../domain';
import { t } from '../i18n';

const SOURCE = 'hoistlog';
const CHANNEL = 'monthly-summary';
const PREF = 'monthly-summary-enabled';
const MONTHS_AHEAD = 12;
const REMIND_HOUR = 9;

export async function summaryEnabled(): Promise<boolean> {
  return (await getPreference(PREF)) === 'true';
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: t.notifications.channelName,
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
 * Local notifications only: no push token, server or tracking. Schedules the next twelve 1st-of-month
 * summaries from the current records. Safe to call after every edit; it replaces earlier ones.
 */
export async function syncSummary(now = new Date()): Promise<number> {
  if (!(await summaryEnabled()) || !(await permitted())) {
    await cancelOurs().catch(() => undefined);
    return 0;
  }
  await ensureChannel();
  await cancelOurs();
  const [tasks, findings] = await Promise.all([listTasks(), listFindings()]);
  let count = 0;
  for (const s of summaryFacts(dateKey(now), tasks, findings, MONTHS_AHEAD)) {
    const fireAt = fromDateKey(s.on);
    fireAt.setHours(REMIND_HOUR, 0, 0, 0);
    if (fireAt.getTime() <= now.getTime()) continue;
    const month = t.monthName(s.on);
    await Notifications.scheduleNotificationAsync({
      content: { title: t.summaryTitle(month), body: t.summaryBody(s.due, s.open, month), data: { source: SOURCE, kind: 'monthly-summary' } },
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

/** Asks for permission at the point of need. Returns false if the user declines; the app keeps working. */
export async function enableSummary(): Promise<boolean> {
  await ensureChannel();
  const allowed = (await permitted()) || (await Notifications.requestPermissionsAsync()).granted;
  if (!allowed) return false;
  await setPreference(PREF, 'true');
  await syncSummary();
  return true;
}

export async function disableSummary(): Promise<void> {
  await setPreference(PREF, 'false');
  await cancelOurs();
}
