import { riskOf } from './board.ts';
import { gap, plus, sayDay, sayDays, type Day } from './day.ts';
import { sayMoney } from './money.ts';
import type { Prefs } from './prefs.ts';
import { nameKey, stepOf, type Core, type Shop, type Supplier } from './shop.ts';

/** What stands behind the tear line of a tag. */
export type Mood = 'over' | 'soon' | 'fine' | 'open' | 'good';
export type Stub = {
  readonly figure: string | null;
  readonly unit: string;
  readonly mood: Mood;
  readonly spoken: string;
};
const day = (n: number): string => (n === 1 ? 'day' : 'days');

export function stubOf(core: Core, today: Day, prefs: Prefs): Stub {
  const step = stepOf(core);
  if (step === 'credited')
    return { figure: null, unit: 'credited', mood: 'good', spoken: 'credited' };
  if (step === 'lost') return { figure: null, unit: 'lost', mood: 'over', spoken: 'lost' };
  if (step === 'credit') {
    const n = Math.max(0, gap(core.returned ?? today, today));
    return {
      figure: String(n),
      unit: `${day(n)} waiting`,
      mood: n >= prefs.creditDays ? 'soon' : 'open',
      spoken: `waiting ${sayDays(n)} for the credit`,
    };
  }
  if (core.returnBy === null)
    return { figure: null, unit: 'no window', mood: 'open', spoken: 'no window' };
  const left = gap(today, core.returnBy);
  const mood = riskOf(core, today, prefs.warnDays);
  if (left < 0)
    return {
      figure: String(-left),
      unit: `${day(-left)} over`,
      mood,
      spoken: `window over by ${sayDays(-left)}`,
    };
  if (left === 0) return { figure: '0', unit: 'last day', mood, spoken: 'last day of the window' };
  return { figure: String(left), unit: `${day(left)} left`, mood, spoken: `${sayDays(left)} left` };
}

export const sayTag = (core: Core, supplier: string, today: Day, prefs: Prefs): string =>
  [
    core.part,
    supplier,
    sayMoney(core.charge, prefs.coin),
    stubOf(core, today, prefs).spoken,
    core.receipt === '' ? '' : `receipt ${core.receipt}`,
    core.job,
  ]
    .filter((text) => text !== '')
    .join(', ');

const USUAL_PARTS = [
  'Alternator',
  'Starter',
  'Brake caliper',
  'Battery',
  'Steering rack',
  'Turbocharger',
  'A/C compressor',
  'Water pump',
];
const MOST_CHOICES = 8;
/** Parts to pick instead of typing: the owner's own by how often they come up, then the usual ones. */
export function partChoices(shop: Shop): readonly string[] {
  const counts = new Map<string, { readonly name: string; readonly times: number }>();
  for (const { part } of shop.cores) {
    const known = counts.get(nameKey(part));
    counts.set(nameKey(part), { name: known?.name ?? part, times: (known?.times ?? 0) + 1 });
  }
  const own = [...counts.values()].sort((a, b) => b.times - a.times).map(({ name }) => name);
  const rest = USUAL_PARTS.filter((name) => !counts.has(nameKey(name)));
  return [...own, ...rest].slice(0, MOST_CHOICES);
}

export function supplierChoices(shop: Shop): readonly Supplier[] {
  const last = new Map<string, number>();
  for (const { supplierId, loggedAt } of shop.cores)
    last.set(supplierId, Math.max(last.get(supplierId) ?? 0, loggedAt));
  return [...shop.suppliers].sort((a, b) => (last.get(b.id) ?? 0) - (last.get(a.id) ?? 0));
}

export const windowEnd = (supplier: Supplier | undefined, bought: Day): Day | null =>
  supplier?.windowDays == null || supplier.windowDays < 1
    ? null
    : plus(bought, supplier.windowDays);

/** On the button for the supplier's own window. Three words at most, so the year pushes out the "By". */
export function windowLabel(end: Day | null, today: Day): string {
  if (end === null) return 'As supplier: open';
  const day = sayDay(end, today);
  return day.split(' ').length > 2 ? day : `By ${day}`;
}
