import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { planNudge, settleNudges } from '../domain/nudges.ts';
import { h24 } from '../clock.ts';
import { getSnapshot, setSettings } from '../store.ts';

const CHANNEL = 'day-reminders';

// A reminder brings the owner back. Over the open app it would only cover the list.
Notifications.setNotificationHandler({
  handleNotification: () => Promise.resolve({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function requestNudgePermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Day reminders', importance: Notifications.AndroidImportance.DEFAULT });
    }
    const now = await Notifications.getPermissionsAsync();
    return now.granted || (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

let queue: Promise<void> = Promise.resolve();

/** Removes reminders already delivered. Used on opening, when they have done their job, and when the data is replaced. */
export function clearDelivered(): void {
  queue = queue.then(async () => {
    try {
      await Notifications.dismissAllNotificationsAsync();
    } catch {
      // Nudges are an extra: a failure never affects the prep list.
    }
  });
}

/**
 * Replaces the single pending nudge with one that is true of the records right now. Never throws.
 * `held`: the pending one has just fallen due over the open app and was not shown.
 */
export function refreshNudge(opened = false, held = false): void {
  queue = queue.then(async () => {
    try {
      const { settings, truck, ready } = getSnapshot();
      if (!ready) return;
      const now = Date.now();
      // Settle first every time: one may have gone out while the app was open.
      const log = settleNudges(settings.log, now, held);
      await Notifications.cancelAllScheduledNotificationsAsync();
      const allowed = (settings.nudges.close || settings.nudges.plan || settings.nudges.short) && (await Notifications.getPermissionsAsync()).granted;
      const lastOpenAt = opened ? now : settings.lastOpenAt || now;
      const plan = allowed ? planNudge({ truck, prefs: settings.nudges, now, lastOpenAt, history: log.history, ignored: log.ignored, h24 }) : null;
      if (plan) {
        await Notifications.scheduleNotificationAsync({
          content: { title: plan.title, body: plan.body, data: { kind: plan.kind } },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(plan.at), ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}) },
        });
      }
      setSettings({ ...getSnapshot().settings, lastOpenAt, log: { ...log, planned: plan } });
    } catch {
      // Nudges are an extra: a failure never affects the prep list.
    }
  });
}
