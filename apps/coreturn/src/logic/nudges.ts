import { gap, momentOf, plus, dayOf, sayDay, sayDays, sayLeft, type Day } from './day.ts';
import { sayMoney } from './money.ts';
import { LINES, sayLine, type NudgeValues } from './nudge-lines.ts';
import type { NudgeKind, Prefs } from './prefs.ts';
import { stepOf, type Core, type Shop } from './shop.ts';
import { sumOf } from './board.ts';
import { sayCores } from './words.ts';

/** A nudge that was shown: about which core or supplier, and with which line of its pool. */
export type Told = {
  readonly kind: NudgeKind;
  readonly subject: string;
  readonly line: number;
  readonly day: Day;
};
export type Nudge = Told & { readonly at: number; readonly title: string; readonly body: string };
export type NudgeAsk = {
  readonly shop: Shop;
  readonly prefs: Prefs;
  readonly now: number;
  readonly lastVisit: number;
  readonly usualHour: number | null;
  /** Nudges in a row after which the app stayed closed. */
  readonly ignored: number;
  readonly past: readonly Told[];
};

/**
 * Nothing changes while the app is closed, so a few nudges can be planned ahead, each as if the last was ignored. These
 * few are also the end of it: after them the phone is quiet until the app is opened again.
 */
export const AHEAD = 3;
/** From then on only what has a date speaks: a window that ends, or a credit that comes due for the first time. */
export const SILENT_AFTER = 21;
const EARLIEST = 8;
const LATEST = 20;
const USUAL_HOUR = 8;
const RIDING_DAYS = 4;
const SAME_SUBJECT_DAYS = 10;
/** A window gets a last word the day before it ends, unless one of the two last days had one already. */
const LAST_WORD = 1;
const LAST_DAYS = 2;
const MOST_TIRED = 5;
/** Days between two nudges, before unanswered ones stretch them, and days of peace after a visit. */
const PACE: Readonly<Record<NudgeKind, { readonly between: number; readonly afterVisit: number }>> =
  {
    window: { between: 2, afterVisit: 1 },
    credit: { between: 4, afterVisit: 2 },
    van: { between: 4, afterVisit: 2 },
  };
/** On a day with several reasons the most pressing one speaks. */
const ORDER: readonly NudgeKind[] = ['window', 'credit', 'van'];

type Matter = { readonly subject: string; readonly values: NudgeValues };
type Ready = {
  readonly ask: NudgeAsk;
  readonly home: readonly Core[];
  readonly van: readonly Core[];
  readonly waiting: readonly Core[];
  readonly names: ReadonlyMap<string, string>;
};
type Fresh = (subject: string) => boolean;

function values(ready: Ready, cores: readonly Core[], on: Day, about: Partial<NudgeValues>) {
  const [first] = cores;
  return {
    part: first?.part ?? '',
    supplier: ready.names.get(first?.supplierId ?? '') ?? '',
    sum: sayMoney(sumOf(cores), ready.ask.prefs.coin),
    cores: sayCores(cores.length),
    left: '',
    date: sayDay(on, on),
    since: '',
    days: '',
    ...about,
  };
}

const soonest = (cores: readonly Core[], day: (c: Core) => Day | null): Core | undefined =>
  [...cores].sort(
    (a, b) =>
      ((day(a) ?? '') < (day(b) ?? '') ? -1 : 1) * Number(day(a) !== day(b)) || b.charge - a.charge,
  )[0];

const MATTERS: Readonly<Record<NudgeKind, (ready: Ready, on: Day, fresh: Fresh) => Matter | null>> =
  {
    window: (ready, on, fresh) => {
      const ending = ready.home.filter((c) => {
        if (c.returnBy === null || !fresh(c.id)) return false;
        const left = gap(on, c.returnBy);
        return left >= 0 && left <= ready.ask.prefs.warnDays;
      });
      const core = soonest(ending, (c) => c.returnBy);
      if (core?.returnBy == null) return null;
      const about = { left: sayLeft(gap(on, core.returnBy)), date: sayDay(core.returnBy, on) };
      return { subject: core.id, values: values(ready, [core], on, about) };
    },
    credit: (ready, on, fresh) => {
      const late = ready.waiting.filter(
        (c) =>
          c.returned !== null && fresh(c.id) && gap(c.returned, on) >= ready.ask.prefs.creditDays,
      );
      const core = soonest(late, (c) => c.returned);
      if (core?.returned == null) return null;
      const about = { date: sayDay(core.returned, on), days: sayDays(gap(core.returned, on)) };
      return { subject: core.id, values: values(ready, [core], on, about) };
    },
    van: (ready, on, fresh) => {
      // Once its window is over, a core is no promise of money any more.
      const good = ready.van.filter((c) => c.returnBy === null || c.returnBy >= on);
      const riding = good.filter(
        (c) => c.pulled !== null && fresh(c.supplierId) && gap(c.pulled, on) >= RIDING_DAYS,
      );
      const oldest = soonest(riding, (c) => c.pulled);
      if (oldest?.pulled == null) return null;
      const load = good.filter((c) => c.supplierId === oldest.supplierId);
      const about = { since: sayDay(oldest.pulled, on), days: sayDays(gap(oldest.pulled, on)) };
      return { subject: oldest.supplierId, values: values(ready, load, on, about) };
    },
  };

const hourFor = ({ prefs, usualHour }: NudgeAsk): number =>
  Math.min(LATEST, Math.max(EARLIEST, prefs.hour ?? usualHour ?? USUAL_HOUR));

const nextLine = (kind: NudgeKind, told: readonly Told[]): number => {
  const last = told.filter((t) => t.kind === kind).at(-1);
  return last === undefined ? 0 : (last.line + 1) % LINES[kind].length;
};

/** A matter on its day, with the next line of its pool. */
function phrase(
  ready: Ready,
  kind: NudgeKind,
  on: Day,
  matter: Matter,
  told: readonly Told[],
): Nudge {
  const line = nextLine(kind, told);
  const words = LINES[kind][line] ?? { title: '', body: '' };
  const { title, body } = sayLine(words, matter.values);
  const { subject } = matter;
  return { kind, subject, line, day: on, at: momentOf(on, hourFor(ready.ask)), title, body };
}

/** The first day up to `last` on which something is worth saying, and what. */
function next(ready: Ready, told: readonly Told[], ignored: number, last: Day): Nudge | null {
  const { ask } = ready;
  const visit = dayOf(new Date(ask.lastVisit));
  const today = dayOf(new Date(ask.now));
  const stretch = Math.min(MOST_TIRED, 1 + ignored);
  const before = told.at(-1)?.day;
  for (let on = plus(today, 1); on <= last; on = plus(on, 1)) {
    const silent = gap(visit, on) > SILENT_AFTER;
    for (const kind of ORDER) {
      const { between, afterVisit } = PACE[kind];
      const early =
        gap(visit, on) < afterVisit ||
        (before !== undefined && gap(before, on) < between * stretch);
      if (early || !ask.prefs.nudges[kind] || (silent && kind === 'van')) continue;
      const fresh: Fresh = (subject) =>
        !told.some(
          (t) =>
            t.subject === subject &&
            (gap(t.day, on) < SAME_SUBJECT_DAYS || (silent && kind === 'credit')),
        );
      const matter = MATTERS[kind](ready, on, fresh);
      if (matter !== null) return phrase(ready, kind, on, matter, told);
    }
  }
  return null;
}

/** The last word on the nearest window that has not had one. It waits for no gap and no silence, only for its day. */
function lastWord(ready: Ready, told: readonly Told[]): Nudge | null {
  const { ask } = ready;
  if (!ask.prefs.nudges.window) return null;
  const today = dayOf(new Date(ask.now));
  const before = told.at(-1)?.day ?? today;
  const free = plus(before > today ? before : today, 1);
  const open = ready.home
    .flatMap((core) => (core.returnBy === null ? [] : [{ core, end: core.returnBy }]))
    .filter(({ core, end }) => {
      const had = told.some(
        (t) => t.kind === 'window' && t.subject === core.id && gap(t.day, end) <= LAST_DAYS,
      );
      return end >= free && !had;
    })
    .sort((a, b) => (a.end < b.end ? -1 : a.end > b.end ? 1 : b.core.charge - a.core.charge));
  const [nearest] = open;
  if (nearest === undefined) return null;
  const { core, end } = nearest;
  const wish = plus(end, -LAST_WORD);
  const on = wish > free ? wish : free;
  const about = { left: sayLeft(gap(on, end)), date: sayDay(end, on) };
  const matter = { subject: core.id, values: values(ready, [core], on, about) };
  return phrase(ready, 'window', on, matter, told);
}

/** The last day on which anything with a date can still come up. */
const farthest = (ready: Ready, from: Day): Day =>
  [
    ...ready.home.map((c) => c.returnBy),
    ...ready.waiting.map((c) =>
      c.returned === null ? null : plus(c.returned, ready.ask.prefs.creditDays),
    ),
  ].reduce<Day>((last, day) => (day !== null && day > last ? day : last), from);

/** Everything that should be waiting on the phone now. Replaces whatever was waiting before. */
export function planNudges(ask: NudgeAsk): readonly Nudge[] {
  const at = (step: string): readonly Core[] => ask.shop.cores.filter((c) => stepOf(c) === step);
  const van = at('van');
  const ready: Ready = {
    ask,
    van,
    home: [...at('job'), ...van],
    waiting: at('credit'),
    names: new Map(ask.shop.suppliers.map((s) => [s.id, s.name])),
  };
  const last = farthest(ready, plus(dayOf(new Date(ask.lastVisit)), SILENT_AFTER));
  const plan: Nudge[] = [];
  let kept = false;
  while (plan.length < AHEAD) {
    const told = [...ask.past, ...plan];
    const usual = next(ready, told, ask.ignored + plan.length, last);
    const word = lastWord(ready, told);
    // One place is kept for the nearest window. Otherwise whichever comes first speaks, a day clear of the other.
    const due =
      word !== null &&
      (usual === null || usual.day >= plus(word.day, -1) || (!kept && plan.length === AHEAD - 1));
    const nudge = due ? word : usual;
    if (nudge === null) break;
    if (due) kept = true;
    plan.push(nudge);
  }
  return plan;
}
