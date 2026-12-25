import { parsePlan, type Plan } from './plan.ts';

/** The part of a synchronous key-value store the shelf needs. Each call is atomic on its own. */
export interface Drawer {
  keys(): readonly string[];
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

export interface Shelf {
  readonly plans: readonly Plan[];
  /** Saved plans that could not be read. They stay where they are. */
  readonly unreadable: number;
  /** Storage could not be read at all, so nothing may be written. */
  readonly blocked: boolean;
}

/** One key per plan and no index, so a write can only ever affect the plan it is for. */
export const PLAN_KEY = 'patchyard.plan.v1.';

export function createShelf(drawer: Drawer) {
  let ready = false;
  let damaged: ReadonlySet<string> = new Set();
  const attempt = (work: () => void): boolean => {
    try {
      work();
      return true;
    } catch {
      return false;
    }
  };
  const planKeys = (): readonly string[] => drawer.keys().filter((k) => k.startsWith(PLAN_KEY));

  return {
    open(): Shelf {
      const plans: Plan[] = [];
      const bad = new Set<string>();
      ready = attempt(() => {
        for (const key of planKeys()) {
          const raw = drawer.get(key);
          if (raw === null) continue;
          try {
            const plan = parsePlan(JSON.parse(raw));
            if (PLAN_KEY + plan.id !== key) throw new RangeError('Saved under another id.');
            plans.push(plan);
          } catch {
            bad.add(key);
          }
        }
      });
      if (!ready) return { plans: [], unreadable: 0, blocked: true };
      damaged = bad;
      return {
        plans: plans.sort((x, y) => y.updatedAt - x.updatedAt),
        unreadable: bad.size,
        blocked: false,
      };
    },

    /** False when nothing was saved; the caller must not show the change as saved. */
    put(plan: Plan): boolean {
      const key = PLAN_KEY + plan.id;
      return ready && !damaged.has(key) && attempt(() => drawer.set(key, JSON.stringify(plan)));
    },

    remove: (id: string): boolean => ready && attempt(() => drawer.remove(PLAN_KEY + id)),

    /** All of them or none, and never over a plan that is already saved. */
    addAll(plans: readonly Plan[]): boolean {
      if (!ready) return false;
      const written: string[] = [];
      const ok = attempt(() => {
        const taken = new Set(planKeys());
        if (plans.some((p) => taken.has(PLAN_KEY + p.id)))
          throw new RangeError('That plan is already saved.');
        for (const p of plans) {
          drawer.set(PLAN_KEY + p.id, JSON.stringify(p));
          written.push(PLAN_KEY + p.id);
        }
      });
      if (!ok) for (const key of written) attempt(() => drawer.remove(key));
      return ok;
    },

    /** Removes every plan, readable or not. After a failure, open again to see what is left. */
    clear: (): boolean =>
      ready &&
      attempt(() => {
        for (const key of planKeys()) drawer.remove(key);
        damaged = new Set();
      }),
  };
}
