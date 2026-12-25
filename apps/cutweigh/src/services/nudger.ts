import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { dayOf } from '../domain/days.ts';
import { remember, settle, usualHour, visit, type NudgeMemory } from '../domain/nudgeMemory.ts';
import { planNudge, type Nudge } from '../domain/nudges.ts';
import { current, isDemo, save } from '../state/ledger.ts';
import { NUDGE_CHANNEL } from '../words.ts';

/** The phone holds one nudge at most, always under this name. */
const NAME = 'cutweigh-nudge';
const CHANNEL = 'tickets';

// With the app open there is nothing to nudge about.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

function update(step: (memory: NudgeMemory) => NudgeMemory): void {
  const { memory } = current();
  const next = step(memory);
  if (next !== memory) save({ memory: next });
}

/** The phone's own switch, which the owner can turn at any time. */
export async function phoneAllows(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

async function nextNudge(now: number): Promise<Nudge | null> {
  const { memory, settingsLost } = current();
  // Settings that were lost may have had a nudge switched off. Until they are saved again, silence is the safe reading.
  if (memory.answer !== 'yes' || settingsLost || !(await phoneAllows())) return null;
  const { tests, settings } = current();
  const { history, hours, lastVisit } = current().memory;
  const today = dayOf(new Date(now));
  return planNudge({
    tests,
    settings,
    history,
    now,
    today,
    lastVisit: lastVisit ?? today,
    usualHour: usualHour(hours),
    allowed: true,
  });
}

/** iOS can wait for an hour on the wall, wherever the phone travels. Android waits for a moment in time. */
function when({ day, at }: Nudge): Notifications.SchedulableNotificationTriggerInput {
  const kinds = Notifications.SchedulableTriggerInputTypes;
  if (Platform.OS === 'android')
    return { type: kinds.DATE, date: new Date(at), channelId: CHANNEL };
  const [year, month, date] = day.split('-').map(Number);
  return {
    type: kinds.CALENDAR,
    repeats: false,
    year,
    month,
    day: date,
    hour: new Date(at).getHours(),
    minute: 0,
  };
}

/** Makes what is waiting on the phone match what the book says now. */
async function match(): Promise<void> {
  if (current().phase !== 'ready') return;
  const now = Date.now();
  update((m) => settle(m, now));
  const nudge = await nextNudge(now);
  const { waiting } = current().memory;
  const there = (await Notifications.getAllScheduledNotificationsAsync()).find(
    (n) => n.identifier === NAME,
  );
  if (nudge) {
    const { title, body, kind, subject } = nudge;
    const same =
      there?.content.title === title && there.content.body === body && waiting?.at === nudge.at;
    if (!same)
      await Notifications.scheduleNotificationAsync({
        identifier: NAME,
        content: { title, body, data: { kind, subject } },
        trigger: when(nudge),
      });
  } else if (there) {
    await Notifications.cancelScheduledNotificationAsync(NAME);
  }
  update((m) => remember(m, nudge));
}

let running: Promise<void> | null = null;
let again = false;
/** Call after any change. Calls that come in while one is running lead to one more run, not to many. */
export function replan(): void {
  if (isDemo) return;
  if (running) {
    again = true;
    return;
  }
  running = match()
    // Nothing of the owner's is lost with a nudge, and the next change tries again.
    .catch(() => undefined)
    .finally(() => {
      running = null;
      if (again) {
        again = false;
        replan();
      }
    });
}

/** The app is in front. */
export function noteVisit(): void {
  if (isDemo || current().phase !== 'ready') return;
  update((m) => visit(m, Date.now()));
  Notifications.dismissAllNotificationsAsync().catch(() => undefined);
  replan();
}

function answer(said: 'yes' | 'no'): void {
  update((m) => (m.answer === said ? m : { ...m, answer: said }));
  replan();
}
export const decline = (): void => answer('no');

/** Nudges are only for somebody who has closed a test and so knows what they are about. */
export const mayAsk = (): boolean => current().tests.some((t) => t.closedOn !== null);

/** The owner said yes, so the phone asks its question. False when that is not allowed, or too early. */
export async function accept(): Promise<boolean> {
  if (!mayAsk()) return false;
  const granted = await ask().catch(() => false);
  answer(granted ? 'yes' : 'no');
  return granted;
}
async function ask(): Promise<boolean> {
  if (Platform.OS === 'android')
    // Android asks nothing before there is a channel.
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: NUDGE_CHANNEL,
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  return (await phoneAllows()) || (await Notifications.requestPermissionsAsync()).granted;
}
