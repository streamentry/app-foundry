import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { recheckDueAt, RECHECK_MINUTES, type Reading } from '../domain/readings.ts';

const SOURCE = 'coldhold';
const CHANNEL = 'rechecks';

export type RecheckResult = 'scheduled' | 'denied' | 'failed';

/** Show a recheck reminder as a banner even while the app is open. Call once at startup. */
export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Recheck reminders',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

async function permitted(): Promise<boolean> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

async function ours(): Promise<Notifications.NotificationRequest[]> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled.filter((n) => n.content.data?.source === SOURCE);
}

/**
 * Schedules one local notification for the recheck of an out-of-range reading. Permission is asked for only
 * when the person taps "Recheck in 30 min". If it is declined the app keeps working and says so.
 */
export async function scheduleRecheck(reading: Reading, unitName: string, now = Date.now()): Promise<RecheckResult> {
  try {
    await ensureChannel();
    const allowed = (await permitted()) || (await Notifications.requestPermissionsAsync()).granted;
    if (!allowed) return 'denied';
    const fireAt = new Date(Math.max(recheckDueAt(reading), now + 5_000));
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Recheck ${unitName}`,
        body: `${RECHECK_MINUTES} minutes have passed. Take another reading and log it in ColdHold.`,
        data: { source: SOURCE, readingId: reading.id, kind: 'recheck' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireAt,
        ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
      },
    });
    return 'scheduled';
  } catch {
    return 'failed';
  }
}

/** Cancels the pending reminder for a reading once its recheck has been logged. Never throws. */
export async function cancelRecheckFor(readingId: string): Promise<void> {
  try {
    const mine = (await ours()).filter((n) => n.content.data?.readingId === readingId);
    await Promise.all(mine.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
  } catch {
    // Reminders are an enhancement; a failure to cancel must not block a save.
  }
}

export async function pendingRecheckCount(): Promise<number> {
  try {
    return (await ours()).length;
  } catch {
    return 0;
  }
}

export async function cancelAllRechecks(): Promise<void> {
  const mine = await ours();
  await Promise.all(mine.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}
