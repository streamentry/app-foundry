import { rank, type Rung } from './compare.ts';
import type { Book, Item } from './types.ts';

export type NudgeKind = 'stale' | 'close';
export interface NudgePrefs { readonly stale: boolean; readonly close: boolean; /** Local hour, clamped to 8 to 20. */ readonly hour: number }
export const DEFAULT_NUDGES: NudgePrefs = { stale: false, close: false, hour: 10 };

export interface SentNudge { readonly kind: NudgeKind; readonly line: number; readonly at: number }
export interface Nudge extends SentNudge { readonly itemId: string; readonly title: string; readonly body: string }
export interface NudgeInput {
  readonly book: Book; readonly prefs: NudgePrefs; readonly now: number; readonly lastOpenAt: number;
  readonly history: readonly SentNudge[]; readonly ignored: number; readonly staleDays: number;
}

const DAY = 86_400_000;
const GAP = 3 * DAY;
const SILENCE = 21 * DAY;
const CLOSE_RATIO = 0.02;

/** {item}, {best} and {next} are filled from the owner's own book. Voice: a dry, observant buyer. */
export const LINES: Readonly<Record<NudgeKind, readonly { readonly title: string; readonly body: string }[]>> = {
  stale: [
    { title: '{item}: is {best} still cheapest?', body: 'That price was confirmed a while back. Suppliers have had time to think.' },
    { title: 'An old price on {item}', body: '{best} won on a number that has not been checked lately.' },
    { title: '{item} may have moved', body: 'Compare the last invoice from {best} with what is in the book.' },
    { title: 'Who has {item} this week?', body: '{best} held the bottom rung last time you looked.' },
    { title: '{item}: same price, really?', body: 'If {best} has not changed it, one tap confirms that.' },
    { title: 'Check the case, not just the price', body: '{item} from {best}: packs shrink more quietly than prices rise.' },
  ],
  close: [
    { title: '{item}: barely apart', body: '{next} is within 2% of {best}. That is a phone call, not a gap.' },
    { title: 'Almost a tie on {item}', body: '{next} could take this one from {best} with a small discount.' },
    { title: '{next} nearly had {item}', body: 'Worth telling them how close it was to {best}.' },
    { title: 'You have leverage on {item}', body: '{best} and {next} are within 2% of each other.' },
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
  for (const item of input.book.items) {
    const pair = leaders(item);
    if (!pair) continue;
    const [first, second] = pair;
    if (input.prefs.stale) out.push({ kind: 'stale', item, from: first.quote.at + input.staleDays * DAY });
    const fresh = Math.max(first.quote.at, second.quote.at);
    if (input.prefs.close && second.delta > 0 && second.delta / first.value < CLOSE_RATIO - 1e-9) out.push({ kind: 'close', item, from: fresh + 2 * DAY });
  }
  return out.sort((a, b) => a.from - b.from);
}

/** The single next local notification, or null. It is re-planned after every change to the book. */
export function planNudge(input: NudgeInput): Nudge | null {
  const { now, history, prefs } = input;
  if (input.ignored >= 2 || now - input.lastOpenAt > SILENCE) return null;
  const last = history.at(-1);
  const earliest = Math.max(now + DAY, last ? last.at + GAP : 0);
  const pick = candidates(input)[0];
  if (!pick) return null;
  const at = atHour(Math.max(pick.from, earliest), prefs.hour);
  if (at - input.lastOpenAt > SILENCE) return null;
  const bank = LINES[pick.kind];
  const previous = [...history].reverse().find((h) => h.kind === pick.kind);
  const line = previous ? (previous.line + 1) % bank.length : 0;
  const [first, second] = leaders(pick.item)!;
  const fill = (s: string): string => s.replaceAll('{item}', pick.item.name).replaceAll('{best}', first.quote.supplier).replaceAll('{next}', second.quote.supplier);
  return { kind: pick.kind, line, at, itemId: pick.item.id, title: fill(bank[line]!.title), body: fill(bank[line]!.body) };
}

export interface NudgeLog { readonly planned: Nudge | null; readonly history: readonly SentNudge[]; readonly ignored: number }
export const EMPTY_LOG: NudgeLog = { planned: null, history: [], ignored: 0 };
const NOTICED = DAY;
const PAUSE = 14 * DAY;

/** Called on opening and before every re-plan: decides whether the planned nudge went out and whether it was ignored. */
export function settleNudges(log: NudgeLog, now: number): NudgeLog {
  const last = log.history.at(-1);
  // Two ignored in a row pause nudges; a visit two weeks later starts afresh.
  const ignored = log.ignored >= 2 && last && now - last.at > PAUSE ? 0 : log.ignored;
  if (!log.planned || log.planned.at > now) return { ...log, ignored, planned: null };
  const { kind, line, at } = log.planned;
  return { planned: null, history: [...log.history, { kind, line, at }].slice(-20), ignored: now - at > NOTICED ? ignored + 1 : 0 };
}
