import type { Hold, Lot, Need, Project, Stash, Tenths, Yarn } from './types.ts';

export const MAX_TENTHS = 99_990;

export type Fault =
  | 'amount'
  | 'missing'
  | 'duplicate-lot'
  | 'over-free'
  | 'other-yarn'
  | 'closed'
  | 'held'
  | 'in-use'
  /** A one-lot need already has yarn from a different lot. */
  | 'other-lot'
  /** The need holds or contains several lots, so it cannot be called one-lot. */
  | 'mixed'
  /** Some of it is used already. */
  | 'started'
  /** The project needs this yarn already. */
  | 'twice';

export type Result = { ok: true; stash: Stash } | { ok: false; fault: Fault };

const ok = (stash: Stash): Result => ({ ok: true, stash });
const no = (fault: Fault): Result => ({ ok: false, fault });

export function isAmount(n: unknown): n is Tenths {
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= MAX_TENTHS;
}

/** A project that can still hold yarn. */
export function isOpen(p: Project): boolean {
  return p.status === 'planned' || p.status === 'making';
}

/** Same lot when the labels match after trimming and ignoring case. Unknown lots never match each other. */
export function sameDyeLot(a: string, b: string): boolean {
  const x = a.trim().toLowerCase();
  return x !== '' && x === b.trim().toLowerCase();
}

export function heldOnLot(stash: Stash, lotId: string): Tenths {
  let sum = 0;
  for (const h of stash.holds) if (h.lotId === lotId) sum += h.amount;
  return sum;
}

export function freeOnLot(stash: Stash, lot: Lot): Tenths {
  return Math.max(0, lot.onHand - heldOnLot(stash, lot.id));
}

export function heldForNeed(stash: Stash, needId: string): Tenths {
  let sum = 0;
  for (const h of stash.holds) if (h.needId === needId) sum += h.amount;
  return sum;
}

/** What a need still has to find: the pattern amount less what is knitted and what is already held. */
export function openAmount(stash: Stash, need: Need): Tenths {
  return Math.max(0, need.amount - need.used - heldForNeed(stash, need.id));
}

export type YarnTotals = { onHand: Tenths; held: Tenths; free: Tenths; lots: number };

export function yarnTotals(stash: Stash, yarnId: string): YarnTotals {
  let onHand = 0;
  let held = 0;
  let free = 0;
  let lots = 0;
  for (const lot of stash.lots) {
    if (lot.yarnId !== yarnId) continue;
    lots += 1;
    onHand += lot.onHand;
    const h = heldOnLot(stash, lot.id);
    held += Math.min(h, lot.onHand);
    free += Math.max(0, lot.onHand - h);
  }
  return { onHand, held, free, lots };
}

// ---------- editing ----------

export function saveYarn(stash: Stash, yarn: Yarn): Stash {
  const rest = stash.yarns.filter((y) => y.id !== yarn.id);
  return { ...stash, yarns: [...rest, yarn] };
}

/** Adds a lot, or changes one. A second lot with the same printed dye lot for the same yarn is refused. */
export function saveLot(stash: Stash, lot: Lot): Result {
  if (!isAmount(lot.onHand)) return no('amount');
  if (!stash.yarns.some((y) => y.id === lot.yarnId)) return no('missing');
  const twin = stash.lots.some(
    (l) => l.id !== lot.id && l.yarnId === lot.yarnId && sameDyeLot(l.dyeLot, lot.dyeLot),
  );
  if (twin) return no('duplicate-lot');
  const before = stash.lots.find((l) => l.id === lot.id);
  if (before && before.yarnId !== lot.yarnId) return no('other-yarn');
  if (lot.onHand < heldOnLot(stash, lot.id)) return no('held');
  return ok({ ...stash, lots: [...stash.lots.filter((l) => l.id !== lot.id), lot] });
}

/** A lot that an open project was begun in stays, even when empty: it says which lot to look for. */
export function removeLot(stash: Stash, lotId: string): Result {
  if (heldOnLot(stash, lotId) > 0) return no('held');
  const openIds = new Set(stash.projects.filter(isOpen).map((p) => p.id));
  if (stash.needs.some((n) => n.lotUsedId === lotId && openIds.has(n.projectId)))
    return no('started');
  return ok({
    ...stash,
    lots: stash.lots.filter((l) => l.id !== lotId),
    needs: stash.needs.map((n) => (n.lotUsedId === lotId ? { ...n, lotUsedId: null } : n)),
  });
}

export function removeYarn(stash: Stash, yarnId: string): Result {
  if (stash.needs.some((n) => n.yarnId === yarnId)) return no('in-use');
  return ok({
    ...stash,
    yarns: stash.yarns.filter((y) => y.id !== yarnId),
    lots: stash.lots.filter((l) => l.yarnId !== yarnId),
  });
}

export function saveProject(stash: Stash, project: Project): Stash {
  const next = {
    ...stash,
    projects: [...stash.projects.filter((p) => p.id !== project.id), project],
  };
  return isOpen(project) ? next : releaseProject(next, project.id);
}

/** Lets go of everything a project holds. The yarn stays on the shelf. */
export function releaseProject(stash: Stash, projectId: string): Stash {
  const needIds = new Set(stash.needs.filter((n) => n.projectId === projectId).map((n) => n.id));
  return { ...stash, holds: stash.holds.filter((h) => !needIds.has(h.needId)) };
}

export function removeProject(stash: Stash, projectId: string): Stash {
  const released = releaseProject(stash, projectId);
  return {
    ...released,
    projects: released.projects.filter((p) => p.id !== projectId),
    needs: released.needs.filter((n) => n.projectId !== projectId),
  };
}

/** Adds a need or changes one. When it asks for less than it holds, the surplus is let go. */
export function saveNeed(stash: Stash, need: Need): Result {
  if (!isAmount(need.amount) || need.amount === 0 || !isAmount(need.used)) return no('amount');
  const project = stash.projects.find((p) => p.id === need.projectId);
  if (!project || !stash.yarns.some((y) => y.id === need.yarnId)) return no('missing');
  const twin = stash.needs.some(
    (n) => n.id !== need.id && n.projectId === need.projectId && n.yarnId === need.yarnId,
  );
  if (twin) return no('twice');
  const before = stash.needs.find((n) => n.id === need.id);
  if (before && before.yarnId !== need.yarnId) {
    if (heldForNeed(stash, need.id) > 0) return no('held');
    if (before.used > 0) return no('started');
  }
  // Which lot was knitted from is a fact that only knitting changes.
  const lotUsedId = before ? before.lotUsedId : null;
  if (before && !before.oneLot && need.oneLot) {
    const lots = lotsOf(stash, before);
    if (lots.size > 1 || (before.used > 0 && lotUsedId === null)) return no('mixed');
  }
  const saved: Need = { ...need, lotUsedId };
  return ok({
    ...stash,
    needs: [...stash.needs.filter((n) => n.id !== need.id), saved],
    holds: trimmed(stash.holds, saved),
  });
}

/** Holds of a need cut back to what it can still use. The smallest go first, so the main lot stays whole longest. */
function trimmed(holds: readonly Hold[], need: Need): readonly Hold[] {
  const mine = holds
    .filter((h) => h.needId === need.id)
    .sort((a, b) => a.amount - b.amount || (a.id < b.id ? -1 : 1));
  let surplus = mine.reduce((sum, h) => sum + h.amount, 0) - Math.max(0, need.amount - need.used);
  if (surplus <= 0) return holds;
  const left = new Map<string, Tenths>();
  for (const h of mine) {
    const cut = Math.min(h.amount, surplus);
    left.set(h.id, h.amount - cut);
    surplus -= cut;
  }
  return holds
    .map((h) => ({ ...h, amount: left.get(h.id) ?? h.amount }))
    .filter((h) => h.amount > 0);
}

/** The lots a need is known to be in: the one it was begun in first, then those it holds. */
function lotsOf(stash: Stash, need: Need): ReadonlySet<string> {
  const lots = new Set<string>();
  if (need.lotUsedId !== null) lots.add(need.lotUsedId);
  for (const h of stash.holds) if (h.needId === need.id) lots.add(h.lotId);
  return lots;
}

/** Begun in a lot that is no longer on record, so nothing on the shelf is known to match it. */
function lotIsLost(need: Need): boolean {
  return need.used > 0 && need.lotUsedId === null;
}

export function removeNeed(stash: Stash, needId: string): Stash {
  return {
    ...stash,
    needs: stash.needs.filter((n) => n.id !== needId),
    holds: stash.holds.filter((h) => h.needId !== needId),
  };
}

/** Sets aside part of a lot for a need. Adds to an existing hold of the same lot. */
export function hold(
  stash: Stash,
  needId: string,
  lotId: string,
  amount: Tenths,
  newId: string,
): Result {
  if (!isAmount(amount) || amount === 0) return no('amount');
  const need = stash.needs.find((n) => n.id === needId);
  const lot = stash.lots.find((l) => l.id === lotId);
  if (!need || !lot) return no('missing');
  if (lot.yarnId !== need.yarnId) return no('other-yarn');
  const project = stash.projects.find((p) => p.id === need.projectId);
  if (!project || !isOpen(project)) return no('closed');
  if (need.oneLot) {
    const lots = lotsOf(stash, need);
    if (lotIsLost(need) || (lots.size > 0 && !lots.has(lotId))) return no('other-lot');
  }
  if (amount > freeOnLot(stash, lot)) return no('over-free');
  const mine = stash.holds.find((h) => h.needId === needId && h.lotId === lotId);
  const holds: Hold[] = mine
    ? stash.holds.map((h) => (h === mine ? { ...h, amount: h.amount + amount } : h))
    : [...stash.holds, { id: newId, needId, lotId, amount }];
  return ok({ ...stash, holds });
}

export function release(stash: Stash, holdId: string): Stash {
  return { ...stash, holds: stash.holds.filter((h) => h.id !== holdId) };
}

/**
 * Yarn from a hold has been knitted: it leaves the shelf, leaves the hold and counts as used.
 * Nothing changes unless all three can change together.
 */
export function knitUp(stash: Stash, holdId: string, amount: Tenths): Result {
  if (!isAmount(amount) || amount === 0) return no('amount');
  const h = stash.holds.find((x) => x.id === holdId);
  if (!h) return no('missing');
  const lot = stash.lots.find((l) => l.id === h.lotId);
  const need = stash.needs.find((n) => n.id === h.needId);
  if (!lot || !need) return no('missing');
  if (amount > h.amount || amount > lot.onHand) return no('over-free');
  const left = h.amount - amount;
  // One lot so far, or null once a second one goes in.
  const lotUsedId = need.used === 0 || need.lotUsedId === lot.id ? lot.id : null;
  return ok({
    ...stash,
    lots: stash.lots.map((l) => (l.id === lot.id ? { ...l, onHand: l.onHand - amount } : l)),
    needs: stash.needs.map((n) =>
      n.id === need.id ? { ...n, used: n.used + amount, lotUsedId } : n,
    ),
    holds:
      left === 0
        ? stash.holds.filter((x) => x.id !== holdId)
        : stash.holds.map((x) => (x.id === holdId ? { ...x, amount: left } : x)),
  });
}

/**
 * Ends a project as finished. What it still holds was either worked in, and leaves the shelf, or goes back to being
 * free. Only the owner knows which.
 */
export function finishProject(stash: Stash, projectId: string, held: 'used' | 'back'): Result {
  const project = stash.projects.find((p) => p.id === projectId);
  if (!project) return no('missing');
  let next = stash;
  if (held === 'used') {
    const needIds = new Set(stash.needs.filter((n) => n.projectId === projectId).map((n) => n.id));
    for (const h of stash.holds.filter((x) => needIds.has(x.needId))) {
      const used = knitUp(next, h.id, h.amount);
      if (!used.ok) return used;
      next = used.stash;
    }
  }
  return ok(saveProject(next, { ...project, status: 'done' }));
}

// ---------- the lot check ----------

export type LotOffer = { lotId: string; dyeLot: string; free: Tenths };

export type Plan =
  /** Nothing left to find. */
  | { kind: 'covered'; lotIds: readonly string[]; mixed: boolean }
  /** One lot can supply everything still open. */
  | { kind: 'one-lot'; lot: LotOffer; open: Tenths }
  /** Something is held in a lot that cannot cover the need, and `lot` can supply all of it instead. */
  | { kind: 'switch'; lot: LotOffer; open: Tenths }
  /** Lots may be mixed and together they are enough. */
  | { kind: 'mix'; take: readonly { lot: LotOffer; amount: Tenths }[]; open: Tenths }
  /** Not enough. `best` is the lot to match, if any. */
  | {
      kind: 'short';
      open: Tenths;
      best: LotOffer | null;
      /** Whole skeins to buy of the best lot. Null when there is no lot to match. */
      buySameLot: number | null;
      /** Whole skeins to buy if everything comes from one new lot instead. */
      buyNewLot: number;
      /** True when all free skeins together would be enough, but only by mixing lots. */
      mixWouldCover: boolean;
      /** The largest unlabeled lot, when it has more free yarn than the lot to match. No shop can match it. */
      loose: LotOffer | null;
    };

const wholeSkeins = (t: Tenths): number => Math.ceil(t / 10);

/** Lots of a yarn with their free amount, most free first, then older first. */
export function offers(stash: Stash, yarnId: string): LotOffer[] {
  return stash.lots
    .filter((l) => l.yarnId === yarnId)
    .map((l) => ({
      lotId: l.id,
      dyeLot: l.dyeLot,
      free: freeOnLot(stash, l),
      createdAt: l.createdAt,
    }))
    .sort((a, b) => b.free - a.free || a.createdAt - b.createdAt || (a.lotId < b.lotId ? -1 : 1))
    .map(({ lotId, dyeLot, free }) => ({ lotId, dyeLot, free }));
}

/**
 * Answers "can this be made from the stash?" for one need.
 *
 * A need that must stay in one lot keeps to the lot it was begun in. While yarn is only held, not used, another lot
 * that covers the whole need is a way out as well. With nothing held yet, the smallest lot that is big enough is
 * offered, so that large lots stay whole for large projects.
 */
export function plan(stash: Stash, need: Need): Plan {
  const lotIds = [...lotsOf(stash, need)];
  const open = openAmount(stash, need);
  if (open === 0) return { kind: 'covered', lotIds, mixed: need.oneLot && lotIds.length > 1 };

  const all = offers(stash, need.yarnId);
  const totalFree = all.reduce((s, o) => s + o.free, 0);

  if (!need.oneLot) {
    if (totalFree < open) {
      return {
        kind: 'short',
        open,
        best: null,
        buySameLot: null,
        buyNewLot: wholeSkeins(open - totalFree),
        mixWouldCover: false,
        loose: null,
      };
    }
    // Use up the small lots first.
    const take: { lot: LotOffer; amount: Tenths }[] = [];
    let left = open;
    for (const o of [...all].reverse()) {
      if (left === 0) break;
      if (o.free === 0) continue;
      const amount = Math.min(o.free, left);
      take.push({ lot: o, amount });
      left -= amount;
    }
    return { kind: 'mix', take, open };
  }

  // One lot only. A lot already started fixes the choice.
  if (lotIds.length > 0 || lotIsLost(need)) {
    const started = all.find((o) => o.lotId === lotIds[0]) ?? null;
    if (lotIds.length === 1 && started && started.free >= open)
      return { kind: 'one-lot', lot: started, open };
    const whole = need.used === 0 ? smallestFit(all, need.amount) : undefined;
    if (whole) return { kind: 'switch', lot: whole, open: need.amount };
    const known = started !== null && started.dyeLot.trim() !== '';
    return {
      kind: 'short',
      open,
      best: started,
      buySameLot: known && started ? wholeSkeins(open - started.free) : null,
      buyNewLot: wholeSkeins(need.amount - need.used),
      mixWouldCover: totalFree >= open,
      loose: null,
    };
  }

  const fit = smallestFit(all, open);
  if (fit) return { kind: 'one-lot', lot: fit, open };

  // Best lot to match: the one with most free yarn whose label is still known.
  const best = all.find((o) => o.free > 0 && isLabeled(o)) ?? null;
  const loose = all.find((o) => o.free > (best?.free ?? 0) && !isLabeled(o)) ?? null;
  return {
    kind: 'short',
    open,
    best,
    buySameLot: best ? wholeSkeins(open - best.free) : null,
    buyNewLot: wholeSkeins(open),
    mixWouldCover: totalFree >= open,
    loose,
  };
}

const isLabeled = (o: LotOffer): boolean => o.dyeLot.trim() !== '';

/** The smallest lot with enough free yarn. One without a label only when no labeled one will do: it cannot be topped up. */
function smallestFit(all: readonly LotOffer[], amount: Tenths): LotOffer | undefined {
  const enough = all.filter((o) => o.free >= amount);
  return enough.findLast(isLabeled) ?? enough.at(-1);
}

/** Carries out a one-lot, switch or mix plan. Any other plan changes nothing. */
export function holdPlan(stash: Stash, need: Need, p: Plan, newId: (i: number) => string): Result {
  if (p.kind === 'one-lot') return hold(stash, need.id, p.lot.lotId, p.open, newId(0));
  if (p.kind === 'switch') {
    const letGo = { ...stash, holds: stash.holds.filter((h) => h.needId !== need.id) };
    return hold(letGo, need.id, p.lot.lotId, p.open, newId(0));
  }
  if (p.kind !== 'mix') return ok(stash);
  let next = stash;
  for (const [i, t] of p.take.entries()) {
    const r = hold(next, need.id, t.lot.lotId, t.amount, newId(i));
    if (!r.ok) return r;
    next = r.stash;
  }
  return ok(next);
}

/** Sets aside what there is now, while the rest still has to be bought. Never brings in a second lot for a one-lot need. */
export function holdPart(stash: Stash, need: Need, p: Plan, newId: (i: number) => string): Result {
  if (p.kind !== 'short') return holdPlan(stash, need, p, newId);
  const from = need.oneLot ? (p.best ? [p.best] : []) : offers(stash, need.yarnId);
  let next = stash;
  for (const [i, o] of from.entries()) {
    const amount = Math.min(o.free, p.open);
    if (amount === 0) continue;
    const r = hold(next, need.id, o.lotId, amount, newId(i));
    if (!r.ok) return r;
    next = r.stash;
  }
  return ok(next);
}

export type ShoppingLine = {
  projectId: string;
  needId: string;
  yarnId: string;
  open: Tenths;
  matchLotId: string | null;
  /** Dye lot to ask for, when matching is possible. */
  matchDyeLot: string | null;
  buySameLot: number | null;
  buyNewLot: number;
};

/**
 * Everything open projects cannot get from the shelf, oldest project first. Yarn that an older project can take, held
 * yet or not, is not offered to a newer one, so this list can ask for more than each project page does by itself.
 */
export function shoppingList(stash: Stash): ShoppingLine[] {
  const lines: ShoppingLine[] = [];
  let left = stash;
  const open = stash.projects
    .filter(isOpen)
    .sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1));
  for (const project of open) {
    for (const need of stash.needs) {
      if (need.projectId !== project.id) continue;
      const p = plan(left, need);
      if (p.kind !== 'short') {
        const taken = holdPlan(left, need, p, (i) => `list-${need.id}-${i}`);
        if (taken.ok) left = taken.stash;
        continue;
      }
      // A short need still takes what the shelf has, so a newer project is not offered the same skeins.
      const claims = need.oneLot ? (p.best ? [p.best] : []) : offers(left, need.yarnId);
      for (const [i, o] of claims.entries()) {
        if (o.free === 0) continue;
        const taken = hold(left, need.id, o.lotId, o.free, `list-${need.id}-${i}`);
        if (taken.ok) left = taken.stash;
      }
      const match = p.best && p.buySameLot !== null ? p.best : null;
      lines.push({
        projectId: project.id,
        needId: need.id,
        yarnId: need.yarnId,
        open: p.open,
        matchLotId: match?.lotId ?? null,
        matchDyeLot: match?.dyeLot.trim() ?? null,
        buySameLot: p.buySameLot,
        buyNewLot: p.buyNewLot,
      });
    }
  }
  return lines;
}

/** Skeins needed for a length, rounded up to a tenth. Null when the skein length is unknown. */
export function tenthsForMetres(metres: number, metresPerSkein: number | null): Tenths | null {
  if (!metresPerSkein || metresPerSkein <= 0 || !Number.isFinite(metres) || metres < 0) return null;
  const t = Math.ceil((metres * 10) / metresPerSkein - 1e-9);
  return isAmount(t) ? t : null;
}

/** What a leftover ball weighs, as tenths of a full skein. Rounded down: a stash that promises too much is worse. */
export function tenthsForGrams(grams: number, gramsPerSkein: number | null): Tenths | null {
  if (!gramsPerSkein || gramsPerSkein <= 0 || !Number.isFinite(grams) || grams < 0) return null;
  const t = Math.floor((grams * 10) / gramsPerSkein + 1e-9);
  return isAmount(t) ? t : null;
}

export function metresFor(amount: Tenths, metresPerSkein: number | null): number | null {
  return metresPerSkein && metresPerSkein > 0 ? Math.round((amount * metresPerSkein) / 10) : null;
}

/** "3.5" for 35, "4" for 40. */
export function formatSkeins(t: Tenths): string {
  return t % 10 === 0 ? String(t / 10) : `${Math.floor(t / 10)}.${t % 10}`;
}

/** Reads "3", "3.5" or "3,5". Null for anything else, including more than one decimal. */
export function parseSkeins(text: string): Tenths | null {
  const m = /^(\d{1,4})(?:[.,](\d))?$/.exec(text.trim());
  if (!m) return null;
  const t = Number(m[1]) * 10 + Number(m[2] ?? 0);
  return isAmount(t) ? t : null;
}
