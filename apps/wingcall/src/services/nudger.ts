import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { queued, visit, type NudgeMemory } from '../domain/nudgeMemory.ts';
import { planNudges, type Nudge } from '../domain/nudges.ts';
import { current, isDemo, save } from '../state/store.ts';

/**
 * Hands the plan to the phone. The phone never holds anything but the latest plan: when that changes, all of it is taken
 * back and given anew. Local notifications only; there is no push token and no server.
 */
const CHANNEL = 'recitals';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const remember = (memory: NudgeMemory): void => {
  if (memory !== current().memory) save({ memory });
};

export async function phoneAllows(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

/** iOS is told an hour on the wall, so the nudge keeps to waking hours after a flight. Android is told a moment. */
function trigger({ at }: Nudge): Notifications.SchedulableNotificationTriggerInput {
  const types = Notifications.SchedulableTriggerInputTypes;
  const when = new Date(at);
  if (Platform.OS === 'android') return { type: types.DATE, date: when, channelId: CHANNEL };
  return {
    type: types.CALENDAR,
    repeats: false,
    year: when.getFullYear(),
    month: when.getMonth() + 1,
    day: when.getDate(),
    hour: when.getHours(),
    minute: 0,
  };
}

/** What the phone was given last, so that it is left alone while that is still right. */
let given: string | null = null;

async function handOver(): Promise<void> {
  const { phase, recitals, house, settings, settingsLost, memory } = current();
  if (phase !== 'ready') return;
  // A switch that was off may be among the lost settings.
  const silent = memory.answer !== 'yes' || settingsLost || !(await phoneAllows());
  const plan = silent
    ? []
    : planNudges({ book: { recitals, house }, now: Date.now(), memory, settings });
  const text = JSON.stringify(plan);
  if (text === given) return;
  given = null;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const [i, nudge] of plan.entries()) {
    const { title, body, recitalId, kind } = nudge;
    await Notifications.scheduleNotificationAsync({
      identifier: `nudge-${i}`,
      content: { title, body, data: { recitalId, kind } },
      trigger: trigger(nudge),
    });
  }
  remember(queued(current().memory, plan));
  given = text;
}

let wanted = false;
let busy = false;
/** Called after every change. Several changes in a row lead to one more round, not to several at once. */
export function replan(): void {
  if (isDemo) return;
  wanted = true;
  if (!busy) void work();
}
async function work(): Promise<void> {
  busy = true;
  while (wanted) {
    wanted = false;
    try {
      await handOver();
    } catch {
      // A nudge is lost and nothing else. The next change tries again.
    }
  }
  busy = false;
}

/** The app is in front. What was shown is judged, and the days ahead are planned from today. */
export function hello(): void {
  if (isDemo || current().phase !== 'ready') return;
  remember(visit(current().memory, Date.now()));
  Notifications.dismissAllNotificationsAsync().catch(() => undefined);
  replan();
}

const answer = (said: 'yes' | 'no'): void => {
  remember({ ...current().memory, answer: said });
  replan();
};
export const sayNo = (): void => answer('no');
/** Our question was answered with yes, so now the phone may ask its own. False when it does not allow it. */
export async function sayYes(): Promise<boolean> {
  let granted = false;
  try {
    if (Platform.OS === 'android')
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Recital nudges',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    granted = (await phoneAllows()) || (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    granted = false;
  }
  answer(granted ? 'yes' : 'no');
  return granted;
}
