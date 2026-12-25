import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { planNudges, recordVisit, settleNudges } from '../core/nudges.ts';
import { getSnapshot, isDemo, saveSettings } from '../store.ts';

const CHANNEL = 'quilt-reminders';

// A reminder brings the quilter back. Over the open app it would only cover the list.
Notifications.setNotificationHandler({
  handleNotification: () =>
    Promise.resolve({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
});

/** Asks the system only when it has not been asked before. */
export async function allowNudges(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Quilt reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    return (
      (await Notifications.getPermissionsAsync()).granted ||
      (await Notifications.requestPermissionsAsync()).granted
    );
  } catch {
    return false;
  }
}

let queue: Promise<void> = Promise.resolve();

/**
 * Cancels every pending reminder and schedules again from the saved plans. Runs on every visit and after every change,
 * one at a time. A failure never affects the plans.
 */
export function refreshNudges(visit = false): void {
  if (isDemo()) return;
  queue = queue.then(async () => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (visit) await Notifications.dismissAllNotificationsAsync();
      const now = Date.now();
      const { plans, settings, settingsReadable } = getSnapshot();
      // Without the real settings nobody can say what was agreed to, so nothing is scheduled or written.
      if (!settingsReadable) return;
      const visits = visit ? recordVisit(settings.visits, now) : settings.visits;
      const log = settleNudges(settings.log, now);
      const wanted = settings.nudges.cut || settings.nudges.shop;
      const allowed = wanted && (await Notifications.getPermissionsAsync()).granted;
      const nudges = allowed ? planNudges({ plans, prefs: settings.nudges, now, log, visits }) : [];
      // Saved before scheduling, so one that was scheduled is never missing from the log.
      saveSettings({
        visits,
        log: {
          ...log,
          planned: nudges.map(({ kind, line, at, planId }) => ({ kind, line, at, planId })),
        },
      });
      for (const n of nudges) {
        await Notifications.scheduleNotificationAsync({
          content: { title: n.title, body: n.body, data: { planId: n.planId } },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(n.at),
            ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
          },
        });
      }
    } catch {
      // Reminders are an extra.
    }
  });
}
