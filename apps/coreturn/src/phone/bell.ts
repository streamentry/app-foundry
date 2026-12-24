import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { look, commit, isDemo } from '../keep/store.ts';
import { planNudges, type Nudge } from '../logic/nudges.ts';
import { planned, settle, usualHour, visited, type Recall } from '../logic/recall.ts';

/** Local notifications. The phone holds the next few; each change to the board takes them all back and plans again. */
const CHANNEL = 'cores';

Notifications.setNotificationHandler({
  // The board is open, so whatever a nudge would say is on it already.
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const recall = (next: Recall): void => {
  if (next !== look().recall) commit({ recall: next });
};

function trigger({ at, day }: Nudge): Notifications.SchedulableNotificationTriggerInput {
  const { DATE, CALENDAR } = Notifications.SchedulableTriggerInputTypes;
  const when = new Date(at);
  if (Platform.OS === 'android') return { type: DATE, date: when, channelId: CHANNEL };
  // On iOS the hour is the one on the wall, wherever the van has gone in the meantime.
  const [year, month, date] = day.split('-').map(Number);
  return {
    type: CALENDAR,
    repeats: false,
    year,
    month,
    day: date,
    hour: when.getHours(),
    minute: 0,
  };
}

export async function phoneAllows(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

async function wanted(now: number): Promise<readonly Nudge[]> {
  const board = look();
  // Settings that were lost may have said no.
  if (board.phase !== 'ready' || board.prefsLost || board.recall.answer !== 'yes') return [];
  if (!(await phoneAllows())) return [];
  const { shop, prefs, recall: known } = look();
  const { lastVisit, hours, ignored, past } = known;
  return planNudges({
    shop,
    prefs,
    now,
    lastVisit: lastVisit ?? now,
    usualHour: usualHour(hours),
    ignored,
    past,
  });
}

async function refill(): Promise<void> {
  const now = Date.now();
  recall(settle(look().recall, now));
  const plan = await wanted(now);
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const [i, nudge] of plan.entries())
    await Notifications.scheduleNotificationAsync({
      identifier: `coreturn-${i}`,
      content: {
        title: nudge.title,
        body: nudge.body,
        data: { kind: nudge.kind, subject: nudge.subject },
      },
      trigger: trigger(nudge),
    });
  if (look().phase === 'ready' && (plan.length > 0 || look().recall.waiting.length > 0))
    recall(planned(look().recall, plan));
}

let line: Promise<void> = Promise.resolve();
let standing = 0;
/** One refill at a time; changes that come in while one is waiting share it. */
export function replan(): Promise<void> {
  if (isDemo || standing > 1) return line;
  standing += 1;
  line = line
    .then(refill)
    // A lost nudge costs nothing. The next change plans again.
    .catch(() => undefined)
    .finally(() => {
      standing -= 1;
    });
  return line;
}

/** The app came to the front. */
export function welcome(): void {
  if (isDemo || look().phase !== 'ready') return;
  recall(visited(look().recall, Date.now()));
  Notifications.dismissAllNotificationsAsync().catch(() => undefined);
  void replan();
}

/** The owner's answer. A yes leads to the phone's own question, and the phone has the last word. */
export async function answerNudges(answer: 'yes' | 'no'): Promise<boolean> {
  const granted = answer === 'yes' && (await askPhone().catch(() => false));
  recall({ ...look().recall, answer: granted ? 'yes' : 'no' });
  await replan();
  return granted;
}
async function askPhone(): Promise<boolean> {
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Cores and credits',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  return (await phoneAllows()) || (await Notifications.requestPermissionsAsync()).granted;
}
