import { addDays, daysBetween, type Day } from './dates.ts';
import { standings, walkOrder, type Standing } from './shop.ts';
import type { Batch, Product, Section, Shop, Step } from './types.ts';

/** What a batch needs on a given day. `fine` needs nothing. */
export type Need = 'pull' | 'final' | 'first' | 'fine';

/** The final markdown falls in the last quarter of the product's markdown days, and never later than the day before. */
export const finalDays = (leadDays: number): number => Math.max(1, Math.floor(leadDays / 4));

/**
 * Where a date stands against a product's markdown days. The date itself is the last day on sale, so a batch
 * is pulled from the day after.
 */
export function stageOn(daysLeft: number, leadDays: number): Need {
  if (daysLeft < 0) return 'pull';
  if (daysLeft <= finalDays(leadDays)) return 'final';
  if (daysLeft <= leadDays) return 'first';
  return 'fine';
}

const RANK: Readonly<Record<Step, number>> = { first: 1, final: 2 };

/**
 * The furthest step already answered. An answer counts for the step the date was at on the day it was given,
 * worked out from the date as it stands now: after a date is corrected, answers given too early no longer count.
 */
export function answeredStep(date: Day, leadDays: number, answerDays: readonly Day[]): Step | null {
  let answered: Step | null = null;
  for (const day of answerDays) {
    const then = stageOn(daysBetween(day, date), leadDays);
    if (then === 'fine') continue;
    if (then === 'first') answered ??= 'first';
    else answered = 'final';
  }
  return answered;
}

/** What is still to do for a batch: its stage, unless that step was already answered. */
export function needOf(stage: Need, answered: Step | null): Need {
  if (stage === 'pull' || stage === 'fine') return stage;
  return answered !== null && RANK[answered] >= RANK[stage] ? 'fine' : stage;
}

export interface Line {
  readonly batch: Batch;
  readonly product: Product;
  readonly section: Section;
  readonly daysLeft: number;
  /** Where the date stands, answered or not. */
  readonly stage: Need;
  /** What is still to do today. */
  readonly need: Need;
  readonly left: number;
  readonly pct: number;
}

const NEED_ORDER: Readonly<Record<Need, number>> = { pull: 0, final: 1, first: 2, fine: 3 };

/** Every open batch as it stands on `today`, soonest date first. */
export function openLines(shop: Shop, today: Day): readonly Line[] {
  const products = new Map(shop.products.map((p) => [p.id, p]));
  const sections = new Map(shop.sections.map((s) => [s.id, s]));
  const all = standings(shop);
  const lines: Line[] = [];
  for (const batch of shop.batches) {
    const st = all.get(batch.id) as Standing;
    if (st.closed) continue;
    const product = products.get(batch.productId);
    const section = product && sections.get(product.sectionId);
    if (!product || !section) continue;
    const daysLeft = daysBetween(today, batch.date);
    const stage = stageOn(daysLeft, product.leadDays);
    lines.push({
      batch,
      product,
      section,
      daysLeft,
      stage,
      need: needOf(stage, answeredStep(batch.date, product.leadDays, st.answerDays)),
      left: st.left,
      pct: st.pct,
    });
  }
  return lines.sort(
    (a, b) =>
      a.batch.date.localeCompare(b.batch.date) ||
      a.product.name.localeCompare(b.product.name) ||
      a.batch.addedAt - b.batch.addedAt,
  );
}

export interface Stop {
  readonly section: Section;
  readonly lines: readonly Line[];
}
export interface Walk {
  /** Sections with something to do, in walking order. */
  readonly stops: readonly Stop[];
  readonly pull: number;
  readonly final: number;
  readonly first: number;
  readonly total: number;
}

/** Today's jobs, shelf by shelf in the order the shop is walked. Within a shelf: pull, then final, then first. */
export function walkOn(shop: Shop, today: Day): Walk {
  const due = openLines(shop, today).filter((l) => l.need !== 'fine');
  const stops: Stop[] = [];
  for (const section of walkOrder(shop)) {
    const lines = due
      .filter((l) => l.section.id === section.id)
      .sort((a, b) => NEED_ORDER[a.need] - NEED_ORDER[b.need]);
    if (lines.length) stops.push({ section, lines });
  }
  const count = (need: Need): number => due.filter((l) => l.need === need).length;
  return {
    stops,
    pull: count('pull'),
    final: count('final'),
    first: count('first'),
    total: due.length,
  };
}

export interface Week {
  /** First day of the seven. */
  readonly from: Day;
  readonly units: number;
  readonly batches: number;
}
export interface Ahead {
  /** Units still on the shelf past their date. */
  readonly overdue: Week;
  /** The coming weeks, starting today. */
  readonly weeks: readonly Week[];
  /** Units dated after the last week shown. */
  readonly later: number;
}

/** Units on the shelf by the week their date falls in, for the chart on Shelf. */
export function ahead(lines: readonly Line[], today: Day, weeks = 6): Ahead {
  const buckets = Array.from({ length: weeks }, (_, i) => ({
    from: addDays(today, i * 7),
    units: 0,
    batches: 0,
  }));
  const overdue = { from: today, units: 0, batches: 0 };
  let later = 0;
  for (const l of lines) {
    if (l.daysLeft < 0) {
      overdue.units += l.left;
      overdue.batches += 1;
      continue;
    }
    const bucket = buckets[Math.floor(l.daysLeft / 7)];
    if (!bucket) {
      later += l.left;
      continue;
    }
    bucket.units += l.left;
    bucket.batches += 1;
  }
  return { overdue, weeks: buckets, later };
}

/** "3 days left", "Last day", "2 days over": the words beside a date. */
export function daysWord(daysLeft: number): string {
  if (daysLeft === 0) return 'Last day';
  if (daysLeft === 1) return '1 day left';
  if (daysLeft > 1) return `${daysLeft} days left`;
  return daysLeft === -1 ? '1 day over' : `${-daysLeft} days over`;
}

/** The first day from `from` on which the walk has jobs, looking `span` days ahead; null if none. */
export function nextWalkDay(shop: Shop, from: Day, span: number): { day: Day; walk: Walk } | null {
  for (let i = 0; i < span; i += 1) {
    const day = addDays(from, i);
    const walk = walkOn(shop, day);
    if (walk.total > 0) return { day, walk };
  }
  return null;
}
