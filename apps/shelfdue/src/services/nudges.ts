import { Alert, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { planNudges, settleNudges } from '../domain/nudges.ts';
import { getSnapshot, setSettings } from '../store.ts';

const CHANNEL = 'shop-notes';

// A note brings the owner back to the log. Over the open app it would only cover the walk it points to.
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
        name: 'Shop notes',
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
 * Replaces every pending note with ones that are true of the log right now, or with none. Never throws.
 * `opened`: the app has just come to the front, which restarts the count towards silence.
 */
export function refreshNudges(opened = false): void {
  queue = queue.then(async () => {
    try {
      const { settings, shop, ready } = getSnapshot();
      if (!ready) return;
      const now = Date.now();
      const settled = settleNudges(settings.log, now);
      await Notifications.cancelAllScheduledNotificationsAsync();
      const { nudges } = settings;
      const allowed =
        (nudges.walk || nudges.month || nudges.quiet) &&
        (await Notifications.getPermissionsAsync()).granted;
      const lastOpenAt = opened ? now : settings.lastOpenAt || now;
      const plan = allowed
        ? planNudges({ shop, prefs: nudges, now, lastOpenAt, log: settled })
        : { notes: [], log: settled };
      for (const note of plan.notes) {
        await Notifications.scheduleNotificationAsync({
          content: { title: note.title, body: note.body, data: { kind: note.kind } },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(note.at),
            ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
          },
        });
      }
      setSettings({ ...getSnapshot().settings, lastOpenAt, log: plan.log });
    } catch {
      // Notes are an extra: a failure never affects the log.
    }
  });
}

/**
 * Asked once, after the first batch is closed: by then the owner has seen what the log is for. Saying no leaves
 * every note off; each can be turned on later in Settings.
 */
export function askAboutNotes(): void {
  const { settings } = getSnapshot();
  if (settings.nudgeAsked) return;
  setSettings({ ...settings, nudgeAsked: true });
  const allow = async (): Promise<void> => {
    if (!(await requestNudgePermission())) return;
    const s = getSnapshot().settings;
    setSettings({ ...s, nudges: { ...s.nudges, walk: true, month: true, quiet: true } });
    refreshNudges();
  };
  Alert.alert(
    'Notes from your log?',
    "Mornings with dates due, last month's losses, and an empty log. Never more than one in a day. Each has a switch in Settings.",
    [
      { text: 'Not now', style: 'cancel' },
      { text: 'Allow notes', onPress: () => void allow() },
    ],
  );
}
