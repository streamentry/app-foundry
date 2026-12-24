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

/** Nothing changes while the app is closed, so a few nudges can be planned ahead, each as if the last was ignored. */
export const AHEAD = 3;
export const SILENT_AFTER = 21;
const EARLIEST = 8;
const LATEST = 20;
const USUAL_HOUR = 8;
const RIDING_DAYS = 4;
const SAME_SUBJECT_DAYS = 10;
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
      const riding = ready.van.filter(
        (c) => c.pulled !== null && fresh(c.supplierId) && gap(c.pulled, on) >= RIDING_DAYS,
      );
      const oldest = soonest(riding, (c) => c.pulled);
      if (oldest?.pulled == null) return null;
      const load = ready.van.filter((c) => c.supplierId === oldest.supplierId);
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

/** The first day from `from` on which something is worth saying, and what. */
function next(ready: Ready, told: readonly Told[], ignored: number, last: Day): Nudge | null {
  const { ask } = ready;
  const visit = dayOf(new Date(ask.lastVisit));
  const today = dayOf(new Date(ask.now));
  const stretch = Math.min(MOST_TIRED, 1 + ignored);
  const before = told.at(-1)?.day;
  for (let on = plus(today, 1); on <= last; on = plus(on, 1)) {
    const fresh: Fresh = (subject) =>
      !told.some((t) => t.subject === subject && gap(t.day, on) < SAME_SUBJECT_DAYS);
    for (const kind of ORDER) {
      const { between, afterVisit } = PACE[kind];
      const early =
        gap(visit, on) < afterVisit ||
        (before !== undefined && gap(before, on) < between * stretch);
      if (early || !ask.prefs.nudges[kind]) continue;
      const matter = MATTERS[kind](ready, on, fresh);
      if (matter === null) continue;
      const line = nextLine(kind, told);
      const words = LINES[kind][line];
      if (words === undefined) continue;
      const { title, body } = sayLine(words, matter.values);
      const { subject } = matter;
      return { kind, subject, line, day: on, at: momentOf(on, hourFor(ask)), title, body };
    }
  }
  return null;
}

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
  const last = plus(dayOf(new Date(ask.lastVisit)), SILENT_AFTER);
  const plan: Nudge[] = [];
  while (plan.length < AHEAD) {
    const nudge = next(ready, [...ask.past, ...plan], ask.ignored + plan.length, last);
    if (nudge === null) break;
    plan.push(nudge);
  }
  return plan;
}
