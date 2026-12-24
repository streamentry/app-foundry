import { clockText } from './amount.ts';
import { addDays, atLocal, dateOf, daysBetween, weekday, weekdayName } from './dates.ts';
import { closedDays, totalOf } from './demand.ts';
import { openDay } from './truck.ts';
import type { Item, Truck } from './types.ts';

/** close: an open day has ended. plan: the evening before a usual trading day. short: an item ran out twice running. */
export type NudgeKind = 'close' | 'plan' | 'short';
export const KINDS: readonly NudgeKind[] = ['close', 'plan', 'short'];
export interface NudgePrefs { readonly close: boolean; readonly plan: boolean; readonly short: boolean; /** Local hour for plan and short, 8 to 20. */ readonly hour: number }
export const DEFAULT_NUDGES: NudgePrefs = { close: false, plan: false, short: false, hour: 17 };

export interface SentNudge { readonly kind: NudgeKind; readonly line: number; readonly at: number; /** What it is about: a day, a date or an item. */ readonly about: string }
export interface Nudge extends SentNudge { readonly title: string; readonly body: string }
export interface NudgeInput {
  readonly truck: Truck; readonly prefs: NudgePrefs; readonly now: number; readonly lastOpenAt: number;
  readonly history: readonly SentNudge[]; readonly ignored: number; readonly h24: boolean;
}

const DAY = 86_400_000;
const HOUR = 3_600_000;
const GAP = 2 * DAY - 4 * HOUR;
const REPEAT = 14 * DAY;
const SILENCE = 21 * DAY;

/** Filled from the owner's own records. Voice: the calm one on the truck, wiping down. No exclamation marks. */
export const LINES: Readonly<Record<NudgeKind, readonly { readonly title: string; readonly body: string }[]>> = {
  close: [
    { title: 'What came back from {pitch}?', body: 'Count the pans before they get washed. The next list is built on this one.' },
    { title: '{pitch}: how did it end?', body: 'What ran out, and when? You know it now. Next week you will not.' },
    { title: 'Before the lids go on', body: '{pitch} is still open here. Two minutes, then it is done.' },
    { title: '{pitch} is not counted yet', body: 'Leftovers are the only honest review of a prep list.' },
    { title: 'Shutters down at {pitch}?', body: 'Write down what is left while it is still in front of you.' },
    { title: 'One last job for {pitch}', body: 'Count what is left, note what ran out, and close the day.' },
  ],
  plan: [
    { title: '{day} is usually {pitch}', body: 'No list yet. Last time you served {customers}.' },
    { title: '{pitch} tomorrow?', body: 'You served {customers} last time. The list takes one number to start.' },
    { title: 'Tomorrow looks like {pitch}', body: 'Worth knowing tonight what has to be made in the morning.' },
    { title: 'A {day} without a list', body: '{pitch} saw {customers} customers last time you were there.' },
    { title: 'The easy half of prep', body: 'If it is {pitch} tomorrow, the quantities can be worked out now.' },
    { title: '{day}, {pitch}, same again?', body: 'It was {customers} customers last time. Change the number if you know better.' },
  ],
  short: [
    { title: '{item} ran out twice running', body: 'Gone by {time} last time. The next list already asks for more.' },
    { title: 'Somebody wanted {item}', body: 'It was gone by {time}, and that was the second time in a row.' },
    { title: '{item}: gone by {time}', body: 'Twice in a row now. Check whether the batch still fits the pan.' },
    { title: 'The {item} question', body: 'Two sell-outs running. A bigger batch, or a higher price?' },
    { title: '{item} keeps leaving early', body: 'Out by {time} last time. The people after that ordered something else.' },
    { title: 'Two empty pans of {item}', body: 'It sold out at both of the last services that had it.' },
  ],
};

interface Candidate { readonly kind: NudgeKind; readonly about: string; readonly at: number; readonly words: Readonly<Record<string, string>> }

/** The minute the service ends, on the phone's clock. */
const endOf = (d: { date: string; start: number; end: number }): number => atLocal(d.end > d.start ? d.date : addDays(d.date, 1), d.end);

function closing(input: NudgeInput): Candidate[] {
  const open = openDay(input.truck);
  if (!open) return [];
  const due = endOf(open) + HOUR;
  const hour = new Date(due).getHours();
  // Late services are asked about the next morning, and so is a day that already had a reminder.
  const last = input.history.at(-1);
  const told = last !== undefined && dateOf(last.at) === dateOf(due);
  const at = hour >= 8 && hour < 22 && !told ? due : atLocal(hour >= 22 || told ? addDays(dateOf(due), 1) : dateOf(due), 9 * 60);
  return [{ kind: 'close', about: open.id, at, words: { pitch: open.pitchName } }];
}

function planning(input: NudgeInput): Candidate[] {
  const open = openDay(input.truck);
  const today = dateOf(input.now);
  const recent = closedDays(input.truck).filter((d) => { const n = daysBetween(d.date, today); return n >= 0 && n <= 28; });
  const out: Candidate[] = [];
  for (let n = 1; n <= 8; n++) {
    const date = addDays(today, n);
    // An open plan is worked on first, but one that was abandoned must not end the reminders for good.
    if (open && daysBetween(open.date, date) < 4) continue;
    const usual = recent.filter((d) => weekday(d.date) === weekday(date));
    // Two services at one pitch on one date are one day of the habit.
    if (new Set(usual.map((d) => d.date)).size < 2) continue;
    const last = usual[0]!;
    out.push({ kind: 'plan', about: date, at: atLocal(addDays(date, -1), input.prefs.hour * 60), words: { day: weekdayName(date), pitch: last.pitchName, customers: String(last.actual) } });
  }
  return out;
}

function running(input: NudgeInput): Candidate[] {
  const days = closedDays(input.truck);
  const before = input.history.at(-1);
  // A moment that has passed or is too close to another reminder moves on instead of being lost.
  const earliest = before ? before.at + GAP : 0;
  const latest = (item: Item): Candidate[] => {
    const seen = days.flatMap((d) => { const line = d.lines.find((l) => l.itemId === item.id); return line && totalOf(line) > 0 ? [{ d, line }] : []; });
    const lasted = seen.findIndex((x) => x.line.out?.soldAt == null);
    const run = lasted < 0 ? seen : seen.slice(0, lasted);
    const last = run[0];
    const second = run.at(-2);
    if (!last || !second) return [];
    // Counted from the second sell-out, so trading every day does not keep moving it.
    const sent = input.history.filter((h) => h.kind === 'short' && h.about === item.id).at(-1);
    const from = Math.max(endOf(second.d) + DAY, sent ? sent.at + REPEAT : 0, earliest, input.now + 1);
    const on = dateOf(from);
    const at = atLocal(on, input.prefs.hour * 60);
    return [{ kind: 'short', about: item.id, at: at >= from ? at : atLocal(addDays(on, 1), input.prefs.hour * 60), words: { item: item.name, time: clockText(last.line.out!.soldAt!, input.h24) } }];
  };
  return input.truck.items.flatMap(latest);
}

const TITLE_NAME = 26;
/** A banner title is one line, so a long name ends at a word. */
function brief(name: string): string {
  const letters = [...name];
  if (letters.length <= TITLE_NAME) return name;
  const cut = letters.slice(0, TITLE_NAME - 1).join('');
  const word = cut.lastIndexOf(' ');
  return `${(word > 0 ? cut.slice(0, word) : cut).replace(/[\s,.;:-]+$/, '')}…`;
}

/** The single next local notification, or null. Times come from the records, so opening the app never pushes one away. */
export function planNudge(input: NudgeInput): Nudge | null {
  const { now, history, prefs, lastOpenAt } = input;
  if (input.ignored >= 3 || now - lastOpenAt > SILENCE) return null;
  const last = history.at(-1);
  // Counting belongs to the day a plan reminder was about, so the two may follow each other.
  const free = (c: Candidate): number => (!last || (c.kind === 'close' && last.kind === 'plan') ? 0 : last.at + GAP);
  const all = [...(prefs.close ? closing(input) : []), ...(prefs.plan ? planning(input) : []), ...(prefs.short ? running(input) : [])];
  const [next] = all
    // One that fell due already is dropped, not sent late: the owner is looking at the app right now.
    .filter((c) => c.at > now && c.at >= free(c) && c.at - lastOpenAt <= SILENCE && !history.some((h) => h.kind === c.kind && h.about === c.about && c.at - h.at < REPEAT))
    .sort((a, b) => a.at - b.at || KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind));
  if (!next) return null;
  const bank = LINES[next.kind];
  const previous = [...history].reverse().find((h) => h.kind === next.kind);
  const line = previous ? (previous.line + 1) % bank.length : 0;
  // One pass, so a name that contains "{item}" is copied as it is.
  const fill = (s: string, short: boolean): string => s.replace(/\{(\w+)\}/g, (_, key: string) => { const w = next.words[key] ?? ''; return short ? brief(w) : w; });
  return { kind: next.kind, about: next.about, at: next.at, line, title: fill(bank[line]!.title, true), body: fill(bank[line]!.body, false) };
}

export interface NudgeLog { readonly planned: Nudge | null; readonly history: readonly SentNudge[]; readonly ignored: number }
export const EMPTY_LOG: NudgeLog = { planned: null, history: [], ignored: 0 };
const NOTICED = DAY;
const PAUSE = 14 * DAY;

/**
 * Called on opening and before every re-plan: decides whether the planned nudge went out and whether it was ignored.
 * `held` means it fell due over the open app, which shows none: nobody saw it, so it is neither sent nor ignored.
 */
export function settleNudges(log: NudgeLog, now: number, held = false): NudgeLog {
  const last = log.history.at(-1);
  // Three ignored in a row pause nudges; a visit two weeks later starts afresh.
  const ignored = log.ignored >= 3 && last && now - last.at > PAUSE ? 0 : log.ignored;
  if (held || !log.planned || log.planned.at > now) return { ...log, ignored, planned: null };
  const { kind, line, at, about } = log.planned;
  return { planned: null, history: [...log.history, { kind, line, at, about }].slice(-20), ignored: now - at > NOTICED ? ignored + 1 : 0 };
}

/** Screens with input that is not saved yet. */
export const FORMS: readonly string[] = ['/plan-form', '/line', '/item-form', '/pitch-form', '/close'];
export const onReminderTap = (path: string): 'open' | 'ask' => (FORMS.includes(path) ? 'ask' : 'open');
