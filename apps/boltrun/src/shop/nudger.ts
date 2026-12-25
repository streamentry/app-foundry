import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { dayOf } from '../core/days.ts';
import { settle, usualHour, visit, waitFor, type Memory } from '../core/memory.ts';
import { planSeries, type Nudge } from '../core/nudge.ts';
import { CHANNEL_NAME } from '../words.ts';
import { isDemo, now, write } from './store.ts';

/** Keeps what waits on the phone equal to what `planSeries` says. Local only; there is no push server. */
const CHANNEL = 'worksheet';
const name = (i: number): string => `boltrun-nudge-${i}`;

// With the app open there is nothing to be reminded of.
Notifications.setNotificationHandler({
  handleNotification: () =>
    Promise.resolve({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
});

function recall(change: (memory: Memory) => Memory): void {
  const { memory } = now();
  const next = change(memory);
  if (next !== memory) write({ memory: next });
}

export const phoneAllows = (): Promise<boolean> =>
  Notifications.getPermissionsAsync().then((p) => p.granted);

async function outlook(): Promise<Nudge[]> {
  const { jobs, settings, settingsLost, memory } = now();
  // Lost settings may have had a kind switched off.
  const allowed = memory.answer === 'yes' && !settingsLost && (await phoneAllows());
  const at = Date.now();
  const today = dayOf(at);
  return planSeries({
    jobs,
    now: at,
    today,
    lastVisit: memory.lastVisit ?? today,
    usualHour: usualHour(memory.hours),
    settings,
    history: memory.history,
    ignored: memory.ignored,
    allowed,
  });
}

/** iOS keeps an hour on the wall through a change of time zone. Android is given a moment (see QA.md). */
function trigger({ at, day }: Nudge): Notifications.SchedulableNotificationTriggerInput {
  const types = Notifications.SchedulableTriggerInputTypes;
  if (Platform.OS === 'android') return { type: types.DATE, date: at, channelId: CHANNEL };
  const [year, month, date] = day.split('-').map(Number);
  return {
    type: types.CALENDAR,
    repeats: false,
    year,
    month,
    day: date,
    hour: new Date(at).getHours(),
    minute: 0,
  };
}

async function sync(): Promise<void> {
  if (now().phase !== 'open') return;
  recall((m) => settle(m, Date.now()));
  const series = await outlook();
  const pending = new Map(
    (await Notifications.getAllScheduledNotificationsAsync()).map((n) => [n.identifier, n.content]),
  );
  const planned = now().memory.waiting;
  for (let i = 0; i < Math.max(series.length, pending.size); i += 1) {
    const [nudge, there] = [series[i], pending.get(name(i))];
    if (!nudge) {
      if (there) await Notifications.cancelScheduledNotificationAsync(name(i));
      continue;
    }
    const { title, body, at, subject } = nudge;
    if (there?.title === title && there.body === body && planned[i]?.at === at) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: name(i),
      content: { title, body, data: { job: subject } },
      trigger: trigger(nudge),
    });
  }
  recall((m) => waitFor(m, series));
}

let running: Promise<void> | null = null;
let again = false;
/** Any number of calls while one is at work lead to one more round, with whatever is true by then. */
export function replan(): void {
  if (isDemo) return;
  if (running) {
    again = true;
    return;
  }
  running = sync()
    // A lost nudge is no loss of work, and the next change tries again.
    .catch(() => undefined)
    .finally(() => {
      running = null;
      if (again) {
        again = false;
        replan();
      }
    });
}

export function noteVisit(): void {
  if (isDemo || now().phase !== 'open') return;
  recall((m) => visit(m, Date.now()));
  Notifications.dismissAllNotificationsAsync().catch(() => undefined);
  replan();
}

function answer(said: 'yes' | 'no'): void {
  recall((m) => ({ ...m, answer: said, ignored: 0 }));
  replan();
}
/** After too many were ignored: starts counting again. */
export function wake(): void {
  recall((m) => ({ ...m, ignored: 0 }));
  replan();
}
export const refuse = (): void => answer('no');

/** The owner has said yes in the app, so now the phone may ask its own question. */
export async function agree(): Promise<boolean> {
  let granted = false;
  try {
    if (Platform.OS === 'android')
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: CHANNEL_NAME,
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    granted = (await phoneAllows()) || (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    granted = false;
  }
  answer(granted ? 'yes' : 'no');
  return granted;
}
