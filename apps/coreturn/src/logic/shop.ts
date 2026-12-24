import { isDay, plus, type Day } from './day.ts';
import { MOST_MONEY } from './money.ts';

export type Supplier = {
  readonly id: string;
  readonly name: string;
  /** Days from the purchase in which the supplier takes a core back; null when the owner has not said. */
  readonly windowDays: number | null;
  readonly note: string;
};
export const LOST_BECAUSE = ['late', 'refused', 'kept', 'other'] as const;
export type LostWhy = (typeof LOST_BECAUSE)[number];
export type End =
  | { readonly kind: 'credited'; readonly day: Day; readonly amount: number }
  | { readonly kind: 'lost'; readonly day: Day; readonly why: LostWhy; readonly note: string };
/** What the owner writes on a tag. */
export type Draft = {
  readonly id: string;
  readonly supplierId: string;
  readonly part: string;
  /** Vehicle or job. Never leaves the phone in a statement or a nudge. */
  readonly job: string;
  readonly receipt: string;
  readonly charge: number;
  readonly bought: Day;
  readonly returnBy: Day | null;
  readonly loggedAt: number;
};
/** Where a core is follows from its days: there is no second field that could disagree with them. */
export type Core = Draft & {
  readonly pulled: Day | null;
  readonly returned: Day | null;
  readonly reference: string;
  readonly end: End | null;
};
export type Shop = { readonly suppliers: readonly Supplier[]; readonly cores: readonly Core[] };
export const EMPTY_SHOP: Shop = { suppliers: [], cores: [] };

export const BINS = ['job', 'van', 'credit'] as const;
export type Bin = (typeof BINS)[number];
export type Step = Bin | 'credited' | 'lost';

export type Fault =
  | 'gone'
  | 'wrong-step'
  | 'nothing-ticked'
  | 'no-name'
  | 'name-taken'
  | 'bad-window'
  | 'supplier-in-use'
  | 'no-supplier'
  | 'no-part'
  | 'too-long'
  | 'bad-sum'
  | 'nothing-received'
  | 'more-than-charge'
  | 'bad-day'
  | 'future-day'
  | 'day-order'
  | 'too-many';
export type Result =
  { readonly ok: true; readonly shop: Shop } | { readonly ok: false; readonly fault: Fault };

export const MOST_CORES = 10_000;
export const MOST_SUPPLIERS = 500;
export const LONGEST_WINDOW = 730;
export const LONGEST = {
  name: 60,
  part: 80,
  job: 120,
  receipt: 40,
  reference: 60,
  note: 200,
} as const;

const no = (fault: Fault): Result => ({ ok: false, fault });
const yes = (shop: Shop): Result => ({ ok: true, shop });

export function stepOf(core: Core): Step {
  if (core.end !== null) return core.end.kind;
  if (core.returned !== null) return 'credit';
  return core.pulled === null ? 'job' : 'van';
}

/** Two names that a person would call the same. */
export const nameKey = (name: string): string =>
  name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en');

export function supplierFault(s: Supplier): Fault | null {
  if (s.name.trim() === '') return 'no-name';
  if (s.name.length > LONGEST.name || s.note.length > LONGEST.note) return 'too-long';
  const { windowDays: w } = s;
  if (w !== null && !(Number.isSafeInteger(w) && w >= 1 && w <= LONGEST_WINDOW))
    return 'bad-window';
  return null;
}

const isSum = (n: number): boolean => Number.isSafeInteger(n) && n > 0 && n <= MOST_MONEY;

function endFault(core: Core, end: End): Fault | null {
  if (!isDay(end.day)) return 'bad-day';
  if (end.day < (core.returned ?? core.pulled ?? core.bought)) return 'day-order';
  if (end.kind === 'lost') return end.note.length > LONGEST.note ? 'too-long' : null;
  if (core.returned === null) return 'wrong-step';
  if (end.amount === 0) return 'nothing-received';
  if (!isSum(end.amount)) return 'bad-sum';
  return end.amount > core.charge ? 'more-than-charge' : null;
}

/** Everything a tag must fulfil, whether it was typed in or came out of a file. */
export function coreFault(core: Core): Fault | null {
  if (core.part.trim() === '') return 'no-part';
  const tooLong = (['part', 'job', 'receipt', 'reference'] as const).some(
    (key) => core[key].length > LONGEST[key],
  );
  if (tooLong) return 'too-long';
  if (!isSum(core.charge)) return 'bad-sum';
  const { bought, returnBy, pulled, returned, end } = core;
  if (![bought, returnBy, pulled, returned].every((day) => day === null || isDay(day)))
    return 'bad-day';
  if (returned !== null && pulled === null) return 'wrong-step';
  if ([pulled, returned].some((day) => day !== null && day < bought)) return 'day-order';
  if (returnBy !== null && returnBy < bought) return 'day-order';
  return end === null ? null : endFault(core, end);
}

export function saveSupplier(shop: Shop, typed: Supplier): Result {
  const supplier = { ...typed, name: typed.name.trim(), note: typed.note.trim() };
  const fault = supplierFault(supplier);
  if (fault !== null) return no(fault);
  const others = shop.suppliers.filter((s) => s.id !== supplier.id);
  if (others.some((s) => nameKey(s.name) === nameKey(supplier.name))) return no('name-taken');
  if (others.length >= MOST_SUPPLIERS) return no('too-many');
  const known = others.length < shop.suppliers.length;
  const suppliers = known
    ? shop.suppliers.map((s) => (s.id === supplier.id ? supplier : s))
    : [...others, supplier];
  return yes({ ...shop, suppliers });
}

export function dropSupplier(shop: Shop, id: string): Result {
  if (shop.cores.some((c) => c.supplierId === id)) return no('supplier-in-use');
  return yes({ ...shop, suppliers: shop.suppliers.filter((s) => s.id !== id) });
}

/** The day it went into the van, or the day it left it when the hand-over was written up late. */
export const vanDay = ({ pulled, returned }: Core): Day | null =>
  pulled !== null && returned !== null && returned < pulled ? returned : pulled;

const lastDay = ({ bought, pulled, returned, end }: Core): Day =>
  [bought, pulled, returned, end?.day ?? null].reduce<Day>(
    (last, day) => (day !== null && day > last ? day : last),
    bought,
  );
/**
 * The day for the next step: today. After a flight west across midnight the trail can be a day ahead of the calendar;
 * then the last day of the trail stands, so that the core can still be closed.
 */
export const dayFor = (core: Core, today: Day): Day => {
  const last = lastDay(core);
  return last > today && last <= plus(today, 1) ? last : today;
};

/** Changes one core, if the change leaves a sound tag that says nothing about tomorrow. */
function rework(
  shop: Shop,
  id: string,
  today: Day,
  work: (core: Core, step: Step) => Core | Fault,
): Result {
  const core = shop.cores.find((c) => c.id === id);
  if (core === undefined) return no('gone');
  const next = work(core, stepOf(core));
  if (typeof next === 'string') return no(next);
  const fault = coreFault(next) ?? futureFault(next, dayFor(core, today));
  if (fault !== null) return no(fault);
  return yes({ ...shop, cores: shop.cores.map((c) => (c.id === id ? next : c)) });
}
const futureFault = (core: Core, today: Day): Fault | null =>
  [core.bought, core.pulled, core.returned, core.end?.day].some((day) => day != null && day > today)
    ? 'future-day'
    : null;

/** Logs a new core in its first bin, or changes what is written on a known one. The step of a known core stays. */
export function saveCore(shop: Shop, typed: Draft, start: 'job' | 'van', today: Day): Result {
  if (!shop.suppliers.some((s) => s.id === typed.supplierId)) return no('no-supplier');
  const { id, supplierId, charge, bought, returnBy } = typed;
  const written = {
    supplierId,
    charge,
    bought,
    returnBy,
    part: typed.part.trim(),
    job: typed.job.trim(),
    receipt: typed.receipt.trim(),
  };
  if (shop.cores.some((c) => c.id === id))
    return rework(shop, id, today, (core) => ({ ...core, ...written }));
  if (shop.cores.length >= MOST_CORES) return no('too-many');
  const core: Core = {
    id,
    ...written,
    loggedAt: typed.loggedAt,
    pulled: start === 'van' ? today : null,
    returned: null,
    reference: '',
    end: null,
  };
  const fault = coreFault(core) ?? futureFault(core, today);
  return fault === null ? yes({ ...shop, cores: [...shop.cores, core] }) : no(fault);
}

export const dropCore = (shop: Shop, id: string): Result =>
  shop.cores.some((c) => c.id === id)
    ? yes({ ...shop, cores: shop.cores.filter((c) => c.id !== id) })
    : no('gone');

export const pull = (shop: Shop, id: string, day: Day, today: Day): Result =>
  rework(shop, id, today, (core, step) =>
    step === 'job' ? { ...core, pulled: day } : 'wrong-step',
  );

/** One visit to one counter: all of these cores, or none. */
export function handOver(
  shop: Shop,
  ids: readonly string[],
  day: Day,
  reference: string,
  today: Day,
): Result {
  if (ids.length === 0) return no('nothing-ticked');
  return ids.reduce<Result>(
    (so, id) =>
      so.ok
        ? rework(so.shop, id, today, (core, step) =>
            step === 'van'
              ? {
                  ...core,
                  returned: day,
                  reference: reference.trim(),
                }
              : 'wrong-step',
          )
        : so,
    yes(shop),
  );
}

export const credit = (shop: Shop, id: string, amount: number, day: Day, today: Day): Result =>
  rework(shop, id, today, (core, step) =>
    step === 'credit' ? { ...core, end: { kind: 'credited', day, amount } } : 'wrong-step',
  );

export const lose = (
  shop: Shop,
  id: string,
  why: LostWhy,
  note: string,
  day: Day,
  today: Day,
): Result =>
  rework(shop, id, today, (core) =>
    core.end === null
      ? { ...core, end: { kind: 'lost', day, why, note: note.trim() } }
      : 'wrong-step',
  );

/** Undoes a move to the van and nothing else, however late it is asked for. */
export function unpull(shop: Shop, id: string): Result {
  return stepBack(shop, id, 'van');
}

/** Taking this step back deletes a day, a sum, a reason or a reference. Only the move to the van holds nothing. */
export const backAsks = (core: Core): boolean => core.end !== null || core.returned !== null;

/** Takes back the step the owner was looking at. A second touch finds another step and is refused. */
export function stepBack(shop: Shop, id: string, seen: Step): Result {
  const core = shop.cores.find((c) => c.id === id);
  if (core === undefined) return no('gone');
  if (stepOf(core) !== seen) return no('wrong-step');
  const before: Core | null =
    core.end !== null
      ? { ...core, end: null }
      : core.returned !== null
        ? { ...core, returned: null, reference: '' }
        : core.pulled !== null
          ? { ...core, pulled: null }
          : null;
  if (before === null) return no('wrong-step');
  return yes({ ...shop, cores: shop.cores.map((c) => (c.id === id ? before : c)) });
}
