import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { arrive, touchSettings, type Memory } from '../nudge/memory.ts';
import { planNudges, type Nudge } from '../nudge/plan.ts';
import { isDemo, now, save } from '../keep/store.ts';

const CHANNEL = 'yard';

// With the app open the yard itself says everything a nudge could say.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const remember = (next: (memory: Memory) => Memory): void => {
  const { memory } = now();
  const changed = next(memory);
  if (changed !== memory) save({ memory: changed });
};

export async function phoneAllows(): Promise<boolean> {
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** On iOS the hour is an hour on the wall, also after a flight. Android only knows moments. */
function when(at: number): Notifications.SchedulableNotificationTriggerInput {
  const d = new Date(at);
  if (Platform.OS === 'ios')
    return {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      day: d.getDate(),
      hour: d.getHours(),
      minute: 0,
      repeats: false,
    };
  return { type: Notifications.SchedulableTriggerInputTypes.DATE, date: d, channelId: CHANNEL };
}

const ring = ({ title, body, kind, about, at }: Nudge): Promise<string> =>
  Notifications.scheduleNotificationAsync({
    content: { title, body, data: { kind, about } },
    trigger: when(at),
  });

/** Takes everything back that is waiting and plans from the yard as it is now. */
async function plan(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const { state, yard, settings, settingsLost, memory } = now();
  // Damaged settings may have said "off", so nothing is sent until they are set again.
  if (state !== 'open' || settingsLost) return;
  const allowed = memory.answer === 'yes' && (await phoneAllows());
  const nudges = allowed ? planNudges({ yard, now: Date.now(), settings, memory }) : [];
  // Written down first. A nudge that is remembered and never comes is better than one that is not counted.
  remember((m) => ({ ...m, planned: nudges.map(({ kind, line, at }) => ({ kind, line, at })) }));
  if (now().memory.planned.length !== nudges.length) return;
  for (const n of nudges) await ring(n);
}

let line: Promise<void> = Promise.resolve();
let waiting = false;
/** Plans again, one after the other. Ten taps in a row lead to one new plan, not to ten. */
export function replan(): void {
  if (isDemo || waiting) return;
  waiting = true;
  line = line
    .then(() => {
      waiting = false;
      return plan();
    })
    // Nudges are an extra. A fault here never stands in the way of the yard.
    .catch(() => undefined);
}

/** The app came to the front. */
export function visited(): void {
  if (isDemo || now().state !== 'open') return;
  remember((m) => arrive(m, Date.now()));
  Notifications.dismissAllNotificationsAsync().catch(() => undefined);
  replan();
}

export const nudgeSettingsTouched = (): void => {
  remember(touchSettings);
  replan();
};
export function declineNudges(): void {
  remember((m) => ({ ...m, answer: 'no' }));
  replan();
}
/** The owner said yes. Only now the phone asks its own question. True when nudges can come. */
export async function acceptNudges(): Promise<boolean> {
  let granted = false;
  try {
    if (Platform.OS === 'android')
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Yard',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    granted = (await phoneAllows()) || (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    granted = false;
  }
  remember((m) => ({ ...touchSettings(m), answer: 'yes' }));
  replan();
  return granted;
}
