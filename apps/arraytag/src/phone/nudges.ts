import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { forPictures, saveMemory, store } from '../keep/roofs.ts';
import { visit, type Waiting } from '../model/memory.ts';
import { planNudges } from '../model/nudge.ts';

const CHANNEL = 'open-roofs';

// While the app is open, a nudge about it has nothing to add.
Notifications.setNotificationHandler({
  handleNotification: () =>
    Promise.resolve({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
});

export async function phoneAllows(): Promise<boolean> {
  try {
    const { granted } = await Notifications.getPermissionsAsync();
    return granted;
  } catch {
    return false;
  }
}

/** iOS can wait for a time on the clock, which holds after a flight. Android waits for a moment. */
function trigger({ at }: Waiting): Notifications.SchedulableNotificationTriggerInput {
  const date = new Date(at);
  if (Platform.OS === 'android')
    return { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL };
  return {
    type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
    repeats: false,
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    minute: 0,
  };
}

const alike = (a: readonly Waiting[], b: readonly Waiting[]): boolean =>
  a.length === b.length &&
  a.every((w, i) => w.at === b[i]?.at && w.title === b[i]?.title && w.body === b[i]?.body);

async function fill(): Promise<void> {
  if (store().phase !== 'open') return;
  saveMemory(visit(store().memory, Date.now()));
  const allowed = store().memory.answer === 'yes' && (await phoneAllows());
  const { jobs, prefs, prefsLost, memory } = store();
  // Settings that were lost may have had a kind switched off.
  const plan = planNudges({ jobs, prefs, memory, now: Date.now(), allowed: allowed && !prefsLost });
  const there = await Notifications.getAllScheduledNotificationsAsync();
  if (alike(plan, memory.waiting) && there.length === plan.length) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const [i, w] of plan.entries())
    await Notifications.scheduleNotificationAsync({
      identifier: `open-roof-${i}`,
      content: { title: w.title, body: w.body, data: { kind: w.kind, subject: w.subject } },
      trigger: trigger(w),
    });
  saveMemory({ ...store().memory, waiting: plan });
}

let turn: Promise<void> = Promise.resolve();
let queued = false;
/** Makes the schedule fit the jobs. Calls that come while one is waiting are answered by that one. */
export function planAgain(): void {
  if (forPictures || queued) return;
  queued = true;
  turn = turn
    .then(() => {
      queued = false;
      return fill();
    })
    // A lost nudge harms no map, and the next change plans again.
    .catch(() => undefined);
}
/** For tests: the schedule is up to date. */
export async function settled(): Promise<void> {
  let seen;
  do {
    seen = turn;
    await seen;
  } while (seen !== turn);
}

export function noteVisit(): void {
  if (forPictures) return;
  Notifications.dismissAllNotificationsAsync().catch(() => undefined);
  planAgain();
}

/** The user's own answer. Only a yes lets the phone put its question. True when nudges can come. */
export async function answerNudges(yes: boolean): Promise<boolean> {
  saveMemory({ ...store().memory, answer: yes ? 'yes' : 'no' });
  let granted = false;
  if (yes)
    try {
      // Android has no question to put until there is a channel.
      if (Platform.OS === 'android')
        await Notifications.setNotificationChannelAsync(CHANNEL, {
          name: 'Open roofs',
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      granted = (await phoneAllows()) || (await Notifications.requestPermissionsAsync()).granted;
    } catch {
      granted = false;
    }
  planAgain();
  return granted;
}
