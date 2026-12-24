import { Alert, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { dayOf } from '../domain/days.ts';
import { opened, settle, usualHour, type Memory } from '../domain/memory.ts';
import { LINES, planNudge, renderLine } from '../domain/nudges.ts';
import { commit, getSnapshot, isDemo } from '../store.ts';

const CHANNEL = 'crates-out';

// Over the open app a reminder would only cover the list it points to.
Notifications.setNotificationHandler({
  handleNotification: () =>
    Promise.resolve({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
});

const remember = (next: (memory: Memory) => Memory): void => {
  const { memory } = getSnapshot();
  const changed = next(memory);
  if (changed !== memory) commit({ memory: changed });
};

export async function remindersAllowed(): Promise<boolean> {
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

export async function requestReminders(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Crates out',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    return (await remindersAllowed()) || (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

let queue: Promise<void> = Promise.resolve();
const inTurn = (work: () => Promise<void>): void => {
  // Reminders are an extra: a failure here never touches the book.
  queue = queue.then(work).catch(() => undefined);
};

async function replan(): Promise<void> {
  if (getSnapshot().status !== 'ready') return;
  remember((m) => settle(m, Date.now()));
  await Notifications.cancelAllScheduledNotificationsAsync();
  remember((m) => (m.pending === null ? m : { ...m, pending: null }));
  // Older Android allows notifications without a question, so the owner's own answer is needed as well.
  const permitted = getSnapshot().memory.answer === 'yes' && (await remindersAllowed());
  const now = Date.now();
  const { book, settings, memory } = getSnapshot();
  const plan = planNudge({
    book,
    now,
    settings,
    history: memory.history,
    lastOpenDay: memory.lastOpenDay ?? dayOf(new Date(now)),
    usualHour: usualHour(memory.openHours),
    permitted,
  });
  const line = plan === null ? undefined : LINES[plan.kind][plan.line];
  if (plan === null || line === undefined) return;
  await Notifications.scheduleNotificationAsync({
    content: { ...renderLine(line, plan.values), data: { kind: plan.kind } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(plan.fireAt),
      ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
    },
  });
  const { day, kind, line: index, fireAt } = plan;
  remember((m) => ({ ...m, pending: { day, kind, line: index, fireAt } }));
}

/** Cancels the pending reminder and schedules the one that is true of the book now, or none. */
export function refreshReminders(): void {
  if (!isDemo) inTurn(replan);
}

/** The app came to the front: a reminder on the lock screen has done its job, and the count towards silence restarts. */
export function noteOpened(): void {
  if (isDemo || getSnapshot().status !== 'ready') return;
  remember((m) => opened(m, Date.now()));
  inTurn(async () => {
    await Notifications.dismissAllNotificationsAsync();
  });
  refreshReminders();
}

const answered = (answer: 'yes' | 'no'): void => {
  remember((m) => ({ ...m, answer }));
  refreshReminders();
};

/** The owner ticked a kind in Settings, which is a yes. */
export const markYes = (): void => answered('yes');

/** True while the question is on screen. Not saved: a question cut short by a restart is put again. */
let asking = false;

/** Asked after a booked stop until there is an answer. The phone's own question follows only a yes. */
export function askOnce(): void {
  const { memory, settings } = getSnapshot();
  if (isDemo || asking || memory.answer !== null) return;
  if (!settings.nudgeOverdue && !settings.nudgeTally) return;
  asking = true;
  const close = (): void => {
    asking = false;
  };
  Alert.alert(
    'Tell me when crates have been out too long?',
    'One reminder at most every three days. The switches are in Settings.',
    [
      {
        text: 'Not now',
        style: 'cancel',
        onPress: () => {
          close();
          answered('no');
        },
      },
      {
        text: 'Tell me',
        onPress: () => {
          close();
          requestReminders().then(
            () => answered('yes'),
            () => undefined,
          );
        },
      },
    ],
    { onDismiss: close },
  );
}
