import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { planNudge, settleNudges } from '../domain/nudges.ts';
import { getSnapshot, setSettings } from '../store.ts';

const CHANNEL = 'farm-notes';

// A note brings the grower back to the log. Over the open app it would only cover the scale reading.
Notifications.setNotificationHandler({
  handleNotification: () =>
    Promise.resolve({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
});

export async function requestNudgePermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Farm notes',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const now = await Notifications.getPermissionsAsync();
    return now.granted || (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

let queue: Promise<void> = Promise.resolve();

/** Removes notes already delivered: on opening they have done their job, and after a restore they may be untrue. */
export function clearDelivered(): void {
  queue = queue.then(async () => {
    try {
      await Notifications.dismissAllNotificationsAsync();
    } catch {
      // Notes are an extra: a failure never affects the log.
    }
  });
}

/**
 * Replaces the single pending note with one that is true of the log right now, or with none. Never throws.
 * `held`: the pending one has just fallen due over the open app and was not shown.
 */
export function refreshNudge(opened = false, held = false): void {
  queue = queue.then(async () => {
    try {
      const { settings, farm, ready } = getSnapshot();
      if (!ready) return;
      const now = Date.now();
      const log = settleNudges(settings.log, now, { opened, held });
      await Notifications.cancelAllScheduledNotificationsAsync();
      const { nudges } = settings;
      const allowed =
        (nudges.unsent || nudges.bed || nudges.week) &&
        (await Notifications.getPermissionsAsync()).granted;
      const lastOpenAt = opened ? now : settings.lastOpenAt || now;
      const plan = allowed
        ? planNudge({
            farm,
            prefs: nudges,
            now,
            lastOpenAt,
            log,
            units: { weight: settings.weight, length: settings.length },
          })
        : null;
      if (plan) {
        await Notifications.scheduleNotificationAsync({
          content: { title: plan.title, body: plan.body, data: { kind: plan.kind } },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(plan.at),
            ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
          },
        });
      }
      setSettings({ ...getSnapshot().settings, lastOpenAt, log: { ...log, planned: plan } });
    } catch {
      // Notes are an extra: a failure never affects the log.
    }
  });
}
