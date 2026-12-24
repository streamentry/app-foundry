import { workOut, type CutLine, type CutPlan } from './cutlist.ts';
import type { Fabric, Plan } from './plan.ts';

export interface NextCut {
  readonly fabric: Fabric;
  readonly line: CutLine;
}

/** The first line that is not cut yet, in the order the list shows. */
export function nextCut(result: CutPlan, cut: readonly string[]): NextCut | null {
  for (const { fabric, lines } of result.fabrics) {
    const line = lines.find((l) => !cut.includes(l.key));
    if (line) return { fabric, line };
  }
  return null;
}

/** The line ticked most recently, for undo. */
export function lastCut(result: CutPlan, cut: readonly string[]): string | null {
  const keys = new Set(result.fabrics.flatMap((f) => f.lines.map((l) => l.key)));
  return [...cut].reverse().find((k) => keys.has(k)) ?? null;
}

export interface Tally {
  readonly cut: number;
  readonly total: number;
}
export function tallyOf(plan: Plan, result: CutPlan = workOut(plan)): Tally {
  const keys = result.fabrics.flatMap((f) => f.lines.map((l) => l.key));
  return { cut: keys.filter((k) => plan.cut.includes(k)).length, total: keys.length };
}

/** Ticks or unticks a line. `finishedFabric` is true only the first time all lines of a fabric are cut. */
export function toggleCut(
  plan: Plan,
  key: string,
  now: number,
): { readonly plan: Plan; readonly finishedFabric: boolean } {
  const home = workOut(plan).fabrics.find((f) => f.lines.some((l) => l.key === key));
  if (!home) return { plan, finishedFabric: false };
  if (plan.cut.includes(key))
    return { plan: { ...plan, cut: plan.cut.filter((k) => k !== key) }, finishedFabric: false };
  const cut = [...plan.cut, key];
  const finishedFabric =
    !plan.finished.includes(home.fabric.id) && home.lines.every((l) => cut.includes(l.key));
  return {
    plan: {
      ...plan,
      cut,
      lastCutAt: now,
      finished: finishedFabric ? [...plan.finished, home.fabric.id] : plan.finished,
    },
    finishedFabric,
  };
}

export type SaveCheck =
  | { readonly kind: 'deleted' }
  | {
      readonly kind: 'ready';
      readonly plan: Plan;
      /** Ticks that the edit makes untrue. */
      readonly lost: number;
      /** The saved plan was edited since this editor opened it, and saving replaces that edit. */
      readonly newer: boolean;
    };

/**
 * What saving a draft would write. An editor can stay open under other screens, so the ticks come from the plan as it
 * is saved now, not from the one the editor was `opened` with.
 */
export function prepareSave(opened: Plan, draft: Plan, stored: Plan | undefined): SaveCheck {
  if (!stored) return { kind: 'deleted' };
  // A fabric this editor has never seen can share an id with one the draft added by itself.
  const shared = (id: string): boolean =>
    opened.fabrics.some((f) => f.id === id) && draft.fabrics.some((f) => f.id === id);
  const { plan } = keepTrueTicks({
    ...draft,
    cut: stored.cut.filter((k) => shared(k.slice(0, k.indexOf(':')))),
    finished: stored.finished.filter(shared),
    lastCutAt: stored.lastCutAt,
    nextFabric: Math.max(draft.nextFabric, stored.nextFabric),
  });
  return {
    kind: 'ready',
    plan,
    lost: stored.cut.length - plan.cut.length,
    newer: stored.updatedAt !== opened.updatedAt,
  };
}

/** After an edit: drops ticks whose line no longer exists as it was cut. */
export function keepTrueTicks(plan: Plan): { readonly plan: Plan; readonly lost: number } {
  const keys = new Set(workOut(plan).fabrics.flatMap((f) => f.lines.map((l) => l.key)));
  const cut = plan.cut.filter((k) => keys.has(k));
  const lost = plan.cut.length - cut.length;
  return { plan: lost === 0 ? plan : { ...plan, cut }, lost };
}
