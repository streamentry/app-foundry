import { gap, type Day } from './day.ts';
import { BINS, stepOf, type Bin, type Core, type Shop, type Supplier } from './shop.ts';

/** `open`: no window to miss, because none was given or the core is back already. */
export type Risk = 'over' | 'soon' | 'fine' | 'open';

export function riskOf(core: Core, today: Day, warnDays: number): Risk {
  const step = stepOf(core);
  if (core.returnBy === null || (step !== 'job' && step !== 'van')) return 'open';
  const left = gap(today, core.returnBy);
  return left < 0 ? 'over' : left <= warnDays ? 'soon' : 'fine';
}

type Heap = { readonly count: number; readonly sum: number };
export type BoardSums = {
  readonly out: number;
  readonly risk: number;
  readonly riskCount: number;
  readonly overCount: number;
  readonly bins: Readonly<Record<Bin, Heap>>;
};

export const sumOf = (cores: readonly Core[]): number =>
  cores.reduce((all, core) => all + core.charge, 0);

export function boardSums(shop: Shop, today: Day, warnDays: number): BoardSums {
  const heap = (bin: Bin): Heap => {
    const cores = shop.cores.filter((c) => stepOf(c) === bin);
    return { count: cores.length, sum: sumOf(cores) };
  };
  const bins = { job: heap('job'), van: heap('van'), credit: heap('credit') };
  const risky = shop.cores.filter((c) => ['over', 'soon'].includes(riskOf(c, today, warnDays)));
  return {
    out: BINS.reduce((all, bin) => all + bins[bin].sum, 0),
    risk: sumOf(risky),
    riskCount: risky.length,
    overCount: risky.filter((c) => riskOf(c, today, warnDays) === 'over').length,
    bins,
  };
}

const NEVER = '9999';
const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const byDeadline = (a: Core, b: Core): number =>
  byText(a.returnBy ?? NEVER, b.returnBy ?? NEVER) || b.charge - a.charge;
const byAge = (a: Core, b: Core): number =>
  byText(a.returned ?? NEVER, b.returned ?? NEVER) || b.charge - a.charge;

export const binCores = (shop: Shop, bin: Bin): readonly Core[] =>
  shop.cores.filter((c) => stepOf(c) === bin).sort(bin === 'credit' ? byAge : byDeadline);

/** Parts in the van can be dealt with on the road, so that bin comes first. */
export const openBin = (shop: Shop): Bin =>
  (['van', 'job', 'credit'] as const).find((bin) => shop.cores.some((c) => stepOf(c) === bin)) ??
  'job';

export type Stop = {
  readonly supplier: Supplier;
  readonly cores: readonly Core[];
  readonly sum: number;
};
/** One stop per supplier, the one with the tightest window first. */
export function dropOffRun(shop: Shop): readonly Stop[] {
  const van = binCores(shop, 'van');
  return shop.suppliers
    .map((supplier) => {
      const cores = van.filter((c) => c.supplierId === supplier.id);
      return { supplier, cores, sum: sumOf(cores) };
    })
    .filter((stop) => stop.cores.length > 0)
    .sort(
      (a, b) =>
        byText(a.cores[0]?.returnBy ?? NEVER, b.cores[0]?.returnBy ?? NEVER) || b.sum - a.sum,
    );
}

export type Outcome = { readonly credited: number; readonly short: number; readonly lost: number };
export type SupplierOutcome = Outcome & { readonly supplier: Supplier; readonly count: number };
export type Closed = Outcome & {
  readonly cores: readonly Core[];
  readonly bySupplier: readonly SupplierOutcome[];
};

const outcome = (cores: readonly Core[]): Outcome =>
  cores.reduce<Outcome>(
    (all, { charge, end }) =>
      end?.kind === 'credited'
        ? {
            ...all,
            credited: all.credited + end.amount,
            short: all.short + charge - end.amount,
          }
        : { ...all, lost: all.lost + charge },
    { credited: 0, short: 0, lost: 0 },
  );
const yearOf = (core: Core): string => core.end?.day.slice(0, 4) ?? '';

/** Closed cores of one year, or of all, newest first. The year is the one in which the core was closed. */
export function closedIn(shop: Shop, year: string | null): Closed {
  const cores = shop.cores
    .filter((c) => c.end !== null && (year === null || yearOf(c) === year))
    .sort((a, b) => byText(b.end?.day ?? '', a.end?.day ?? '') || b.loggedAt - a.loggedAt);
  const bySupplier = shop.suppliers
    .map((supplier) => {
      const theirs = cores.filter((c) => c.supplierId === supplier.id);
      return { supplier, count: theirs.length, ...outcome(theirs) };
    })
    .filter((row) => row.count > 0)
    .sort((a, b) => b.credited + b.short + b.lost - (a.credited + a.short + a.lost));
  return { cores, ...outcome(cores), bySupplier };
}
export const closedYears = (shop: Shop): readonly string[] =>
  [...new Set(shop.cores.map(yearOf).filter((y) => y !== ''))].sort().reverse();

export type SupplierSums = {
  readonly open: number;
  readonly sum: number;
  readonly waiting: number;
};
export function supplierSums(shop: Shop, supplierId: string): SupplierSums {
  const open = shop.cores.filter((c) => c.supplierId === supplierId && c.end === null);
  return {
    open: open.length,
    sum: sumOf(open),
    waiting: sumOf(open.filter((c) => stepOf(c) === 'credit')),
  };
}
