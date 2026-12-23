import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { planNudge, settleNudges } from '../domain/nudges.ts';
import { getSnapshot, setSettings } from '../store.ts';

const CHANNEL = 'price-checks';

// A price check brings the owner back. Over the open app it would only cover the price being checked.
Notifications.setNotificationHandler({
  handleNotification: () => Promise.resolve({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function requestNudgePermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Price checks', importance: Notifications.AndroidImportance.DEFAULT });
    }
    const now = await Notifications.getPermissionsAsync();
    return now.granted || (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

let queue: Promise<void> = Promise.resolve();

/** Removes price checks already delivered. Used on opening, when they have done their job, and when the book is replaced. */
export function clearDelivered(): void {
  queue = queue.then(async () => {
    try {
      await Notifications.dismissAllNotificationsAsync();
    } catch {
      // Nudges are an extra: a failure never affects the price book.
    }
  });
}

/**
 * Replaces the single pending nudge with one that is true of the book right now. Never throws.
 * `held`: the pending one has just fallen due over the open app and was not shown.
 */
export function refreshNudge(opened = false, held = false): void {
  queue = queue.then(async () => {
    try {
      const { settings, book, ready } = getSnapshot();
      if (!ready) return;
      const now = Date.now();
      // Settle first every time: one may have gone out while the app was open.
      const log = settleNudges(settings.log, now, held);
      await Notifications.cancelAllScheduledNotificationsAsync();
      const allowed = (settings.nudges.stale || settings.nudges.close) && (await Notifications.getPermissionsAsync()).granted;
      const lastOpenAt = opened ? now : settings.lastOpenAt || now;
      const plan = allowed ? planNudge({ book, prefs: settings.nudges, now, lastOpenAt, history: log.history, ignored: log.ignored, staleDays: settings.staleDays, pending: settings.log.planned }) : null;
      if (plan) {
        await Notifications.scheduleNotificationAsync({
          content: { title: plan.title, body: plan.body, data: { itemId: plan.itemId } },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(plan.at), ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}) },
        });
      }
      setSettings({ ...getSnapshot().settings, lastOpenAt, log: { ...log, planned: plan } });
    } catch {
      // Nudges are an extra: a failure never affects the price book.
    }
  });
}
