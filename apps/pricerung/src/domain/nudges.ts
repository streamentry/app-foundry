import { rank, type Rung } from './compare.ts';
import type { Book, Item } from './types.ts';

export type NudgeKind = 'stale' | 'close';
export interface NudgePrefs { readonly stale: boolean; readonly close: boolean; /** Local hour, clamped to 8 to 20. */ readonly hour: number }
export const DEFAULT_NUDGES: NudgePrefs = { stale: false, close: false, hour: 10 };

export interface SentNudge { readonly kind: NudgeKind; readonly line: number; readonly at: number; readonly itemId: string }
export interface Nudge extends SentNudge { readonly title: string; readonly body: string }
export interface NudgeInput {
  readonly book: Book; readonly prefs: NudgePrefs; readonly now: number; readonly lastOpenAt: number;
  readonly history: readonly SentNudge[]; readonly ignored: number; readonly staleDays: number;
  /** What was scheduled before this plan. It keeps its time while it is still true. */
  readonly pending?: SentNudge | null;
}

const DAY = 86_400_000;
const GAP = 3 * DAY;
/** The same reminder about the same item waits this long, so one item cannot hold every turn. */
const REPEAT = 14 * DAY;
const SILENCE = 21 * DAY;
const CLOSE_RATIO = 0.02;

/** {item}, {best} and {next} are filled from the owner's own book. Voice: a dry, observant buyer. Titles leave suppliers to the text: a long one would push the item off the banner. */
export const LINES: Readonly<Record<NudgeKind, readonly { readonly title: string; readonly body: string }[]>> = {
  stale: [
    { title: '{item}: still cheapest?', body: '{best} won this one a while back. Suppliers have had time to think.' },
    { title: 'An old price on {item}', body: '{best} is still in first place on a number nobody has checked lately.' },
    { title: '{item} may have moved', body: 'Compare the last invoice from {best} with what is in the book.' },
    { title: 'Who has {item} this week?', body: '{best} held the bottom rung last time you looked.' },
    { title: '{item}: same price, really?', body: 'If {best} has not changed it, open the price and save it to confirm.' },
    { title: 'Check the case, not just the price', body: '{item} from {best}: packs shrink more quietly than prices rise.' },
  ],
  close: [
    { title: '{item}: barely apart', body: '{next} is within 2% of {best}. That is a phone call, not a gap.' },
    { title: 'Almost a tie on {item}', body: '{next} could take this one from {best} with a small discount.' },
    { title: '{item}: a near miss', body: '{next} almost beat {best}. Worth telling them how close it was.' },
    { title: '{item}: you have leverage', body: '{best} and {next} are within 2% of each other.' },
    { title: '{item}: two suppliers, nearly one price', body: 'When {best} and {next} are this close, delivery day can decide it.' },
    { title: 'A narrow win on {item}', body: '{best} leads {next} by less than 2%.' },
  ],
};

const atHour = (ms: number, hour: number): number => {
  const d = new Date(ms);
  d.setHours(Math.min(20, Math.max(8, Math.round(hour))), 0, 0, 0);
  return d.getTime() < ms ? d.setDate(d.getDate() + 1) : d.getTime();
};

/** The lowest price and the lowest from a different supplier; null when only one supplier has prices. */
function leaders(item: Item): readonly [Rung, Rung] | null {
  const rungs = rank(item, 'unit');
  const first = rungs[0];
  const second = rungs.find((r) => r.quote.supplier !== first?.quote.supplier);
  return first && second ? [first, second] : null;
}

interface Candidate { readonly kind: NudgeKind; readonly item: Item; readonly from: number }

function candidates(input: NudgeInput): Candidate[] {
  const out: Candidate[] = [];
  const add = (kind: NudgeKind, item: Item, from: number): void => {
    const sent = input.history.filter((h) => h.kind === kind && h.itemId === item.id).at(-1);
    out.push({ kind, item, from: sent ? Math.max(from, sent.at + REPEAT) : from });
  };
  for (const item of input.book.items) {
    const pair = leaders(item);
    if (!pair) continue;
    const [first, second] = pair;
    if (input.prefs.stale) add('stale', item, first.quote.at + input.staleDays * DAY);
    const fresh = Math.max(first.quote.at, second.quote.at);
    if (input.prefs.close && second.delta > 0 && second.delta / first.value < CLOSE_RATIO - 1e-9) add('close', item, fresh + 2 * DAY);
  }
  return out;
}

/** The scheduled reminder, if it is still true. Without this, opening the app daily would push it away for ever. */
function kept(input: NudgeInput, all: readonly Candidate[]): Candidate | null {
  const { pending, now, history, prefs } = input;
  const last = history.at(-1);
  if (!pending || pending.at <= now || (last && pending.at < last.at + GAP) || atHour(pending.at, prefs.hour) !== pending.at) return null;
  return all.find((c) => c.kind === pending.kind && c.item.id === pending.itemId && c.from <= pending.at) ?? null;
}

const TITLE_NAME = 24;
/** Shorter than this, the part before a comma is only a category: "Beef" does not say which beef. */
const TELLING_NAME = 8;
/** A banner title is one line: a long item name ends at its comma or a word, so the question after it can still be read. */
function brief(name: string): string {
  const letters = [...name];
  if (letters.length <= TITLE_NAME) return name;
  const [main] = name.split(',');
  if (main && [...main].length <= TITLE_NAME && [...main].length >= TELLING_NAME) return main;
  const cut = letters.slice(0, TITLE_NAME - 1).join('');
  const word = cut.lastIndexOf(' ');
  return `${(word > 0 ? cut.slice(0, word) : cut).replace(/[\s,.;:-]+$/, '')}…`;
}

/** The single next local notification, or null. It is re-planned after every change to the book. */
export function planNudge(input: NudgeInput): Nudge | null {
  const { now, history, prefs } = input;
  if (input.ignored >= 2 || now - input.lastOpenAt > SILENCE) return null;
  const last = history.at(-1);
  const earliest = Math.max(now + DAY, last ? last.at + GAP : 0);
  // Earliest first. Among those due by then, the kind that did not go last gets its turn.
  const turn = (c: Candidate): number => (c.kind === last?.kind ? 1 : 0);
  const all = candidates(input);
  const keep = kept(input, all);
  const [next] = [...all].sort((a, b) => Math.max(a.from, earliest) - Math.max(b.from, earliest) || turn(a) - turn(b) || a.from - b.from);
  if (!next) return null;
  const soonest = atHour(Math.max(next.from, earliest), prefs.hour);
  const held = keep && input.pending && input.pending.at <= soonest ? input.pending.at : null;
  const pick = keep && held !== null ? keep : next;
  const at = held ?? soonest;
  if (at - input.lastOpenAt > SILENCE) return null;
  const bank = LINES[pick.kind];
  const previous = [...history].reverse().find((h) => h.kind === pick.kind);
  const line = previous ? (previous.line + 1) % bank.length : 0;
  const [first, second] = leaders(pick.item)!;
  const names: Readonly<Record<string, string>> = { item: pick.item.name, best: first.quote.supplier, next: second.quote.supplier };
  // One pass, so a name that contains "$" or "{best}" is copied as it is.
  const fill = (s: string, values = names): string => s.replace(/\{(item|best|next)\}/g, (_, key: string) => values[key]!);
  const { title, body } = bank[line]!;
  const short = brief(pick.item.name);
  // Two items can share a shortened name, so the text then says which one it is.
  const full = short !== pick.item.name && !body.includes('{item}') ? `${pick.item.name}. ` : '';
  return { kind: pick.kind, line, at, itemId: pick.item.id, title: fill(title, { ...names, item: short }), body: full + fill(body) };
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
  // Two ignored in a row pause nudges; a visit two weeks later starts afresh.
  const ignored = log.ignored >= 2 && last && now - last.at > PAUSE ? 0 : log.ignored;
  if (held || !log.planned || log.planned.at > now) return { ...log, ignored, planned: null };
  const { kind, line, at, itemId } = log.planned;
  return { planned: null, history: [...log.history, { kind, line, at, itemId }].slice(-20), ignored: now - at > NOTICED ? ignored + 1 : 0 };
}

/** Screens shown as a sheet over another one, with input that is not saved yet. */
export const FORMS: readonly string[] = ['/item-form', '/price-form'];

/** What a tapped reminder does from where the owner is: a form may hold unsaved input, so it asks first. */
export const onReminderTap = (path: string, itemId: string): 'open' | 'ask' | 'stay' =>
  FORMS.includes(path) ? 'ask' : path === `/item/${itemId}` ? 'stay' : 'open';
