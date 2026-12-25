import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { onVisit, scheduled, usualHour, type Memory } from '../core/memory.ts';
import { planNudges, type Nudge } from '../core/nudge.ts';
import { commit, isDemo, look } from '../shelf/store.ts';

/** Local notifications only. After each change all of them are taken back and the few that are still true set again. */
const CHANNEL = 'hires';

Notifications.setNotificationHandler({
  // The app is open, and what a nudge would say is on the screen.
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const remember = (memory: Memory): void => {
  commit({ memory });
};
export const nudgesAllowed = async (): Promise<boolean> =>
  (await Notifications.getPermissionsAsync()).granted;

async function plan(now: number): Promise<readonly Nudge[]> {
  const { phase, settingsLost, memory } = look();
  // Lost settings may have said no.
  if (phase !== 'ready' || settingsLost || memory.answer !== 'yes') return [];
  if (!(await nudgesAllowed())) return [];
  const { hires, settings, memory: known } = look();
  return planNudges({
    hires,
    settings,
    now,
    lastVisit: known.lastVisit ?? now,
    usualHour: usualHour(known.hours),
    ignored: known.ignored,
    told: known.told,
  });
}

async function set(): Promise<void> {
  const nudges = await plan(Date.now());
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const { kind, hire, day, at, title, body } of nudges)
    await Notifications.scheduleNotificationAsync({
      identifier: `hireshot-${day}`,
      content: { title, body, data: { kind, hire } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(at),
        ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
      },
    });
  const { memory } = look();
  if (nudges.length > 0 || memory.waiting.length > 0) remember(scheduled(memory, nudges));
}

let running: Promise<void> | null = null;
let again = false;
/** One at a time. A change that comes while it runs makes it run once more. */
export function replan(): Promise<void> {
  if (isDemo) return Promise.resolve();
  if (running !== null) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      // A nudge that was not set costs nothing; the next change plans again.
      await set().catch(() => undefined);
    } while (again);
    running = null;
  })();
  return running;
}

/** The app came to the front. */
export function visit(): void {
  if (isDemo || look().phase !== 'ready') return;
  remember(onVisit(look().memory, Date.now()));
  Notifications.dismissAllNotificationsAsync().catch(() => undefined);
  void replan();
}

async function ask(): Promise<boolean> {
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Returns and deposits',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  return (await nudgesAllowed()) || (await Notifications.requestPermissionsAsync()).granted;
}
/** The user's answer. After a yes the phone asks its own question, and the phone has the last word. */
export async function answerNudges(answer: 'yes' | 'no'): Promise<boolean> {
  const granted = answer === 'yes' && !isDemo && (await ask().catch(() => false));
  remember({ ...look().memory, answer: granted ? 'yes' : 'no' });
  await replan();
  return granted;
}
