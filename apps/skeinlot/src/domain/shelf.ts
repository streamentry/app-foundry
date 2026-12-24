import { isOpen, plan } from './stash.ts';
import type { Lot, Need, Project, Stash, Tenths, Yarn } from './types.ts';
import type { Plan } from './stash.ts';

export type ShelfLot = { readonly lot: Lot; readonly held: Tenths; readonly free: Tenths };
export type ShelfYarn = {
  readonly yarn: Yarn;
  /** Most yarn first; empty lots last. */
  readonly lots: readonly ShelfLot[];
  readonly onHand: Tenths;
  readonly held: Tenths;
  readonly free: Tenths;
};

const alphabetical = (a: string, b: string): number =>
  a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });

/** Every yarn with its lots and counts, by name. One pass over the stash, however long the shelf is. */
export function shelfOf(stash: Stash): ShelfYarn[] {
  const heldOn = new Map<string, Tenths>();
  for (const h of stash.holds) heldOn.set(h.lotId, (heldOn.get(h.lotId) ?? 0) + h.amount);
  const lotsOf = new Map<string, ShelfLot[]>();
  for (const lot of stash.lots) {
    const held = heldOn.get(lot.id) ?? 0;
    const row = { lot, held, free: Math.max(0, lot.onHand - held) };
    const rows = lotsOf.get(lot.yarnId);
    if (rows) rows.push(row);
    else lotsOf.set(lot.yarnId, [row]);
  }
  return stash.yarns
    .map((yarn) => {
      const lots = (lotsOf.get(yarn.id) ?? []).sort(
        (a, b) => b.lot.onHand - a.lot.onHand || a.lot.createdAt - b.lot.createdAt,
      );
      const add = (pick: (l: ShelfLot) => Tenths): Tenths => lots.reduce((n, l) => n + pick(l), 0);
      return {
        yarn,
        lots,
        onHand: add((l) => l.lot.onHand),
        held: add((l) => l.held),
        free: add((l) => l.free),
      };
    })
    .sort(
      (a, b) =>
        alphabetical(a.yarn.name, b.yarn.name) ||
        alphabetical(a.yarn.colour, b.yarn.colour) ||
        a.yarn.createdAt - b.yarn.createdAt,
    );
}

/** The start of a new yarn from the same maker: what the label repeats is kept, what differs is left open. */
export const sameMake = (yarn: Yarn): Omit<Yarn, 'id' | 'createdAt'> => ({
  name: yarn.name,
  metresPerSkein: yarn.metresPerSkein,
  gramsPerSkein: yarn.gramsPerSkein,
  place: yarn.place,
  colour: '',
  shade: null,
  note: '',
});

/** Places in use, each once however it was typed. */
export function placesOf(stash: Stash): string[] {
  const seen = new Map<string, string>();
  for (const y of stash.yarns) {
    const place = y.place.trim();
    if (place !== '' && !seen.has(place.toLowerCase())) seen.set(place.toLowerCase(), place);
  }
  return [...seen.values()].sort(alphabetical);
}

/** Yarns kept in a place, where name, color, place, note or a dye lot holds every word typed. */
export function findOnShelf(
  shelf: readonly ShelfYarn[],
  place: string | null,
  typed: string,
): readonly ShelfYarn[] {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  if (place === null && words.length === 0) return shelf;
  const at = place?.toLowerCase();
  return shelf.filter(({ yarn, lots }) => {
    if (at !== undefined && yarn.place.trim().toLowerCase() !== at) return false;
    const text = [yarn.name, yarn.colour, yarn.place, yarn.note, ...lots.map((l) => l.lot.dyeLot)]
      .join('\n')
      .toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

export type NeedPlan = { readonly need: Need; readonly yarn: Yarn; readonly plan: Plan };
/** `ready`: everything still open can be held now. */
export type Verdict = 'empty' | 'covered' | 'ready' | 'short' | 'closed';
export type ProjectRow = {
  readonly project: Project;
  readonly needs: readonly NeedPlan[];
  readonly verdict: Verdict;
};

export function needsOf(stash: Stash, projectId: string): NeedPlan[] {
  const yarns = new Map(stash.yarns.map((y) => [y.id, y]));
  return stash.needs
    .filter((n) => n.projectId === projectId)
    .flatMap((need) => {
      const yarn = yarns.get(need.yarnId);
      return yarn ? [{ need, yarn, plan: plan(stash, need) }] : [];
    })
    .sort((a, b) => alphabetical(a.yarn.name, b.yarn.name) || (a.need.id < b.need.id ? -1 : 1));
}

function verdictOf(project: Project, needs: readonly NeedPlan[]): Verdict {
  if (!isOpen(project)) return 'closed';
  if (needs.length === 0) return 'empty';
  if (needs.some((n) => n.plan.kind === 'short')) return 'short';
  return needs.every((n) => n.plan.kind === 'covered') ? 'covered' : 'ready';
}

const ORDER = { making: 0, planned: 1, done: 2, dropped: 3 } as const;

/** In work first, then planned, then the closed ones; newest first within each. */
export function projectRows(stash: Stash): ProjectRow[] {
  return [...stash.projects]
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.createdAt - a.createdAt)
    .map((project) => {
      const needs = needsOf(stash, project.id);
      return { project, needs, verdict: verdictOf(project, needs) };
    });
}
