import { plus, type Day } from './day.ts';
import { USUAL, type Prefs } from './prefs.ts';
import type { Core, Shop } from './shop.ts';

/** Made-up shop for store pictures (EXPO_PUBLIC_DEMO_SEED=1). It is shown and never written, and nothing is scheduled. */
export const DEMO_PREFS: Prefs = { ...USUAL, business: 'Harlow Mobile Repair' };

type Line = readonly [
  part: string,
  supplier: number,
  charge: number,
  bought: number,
  pulled: number | null,
  returned: number | null,
  credited: number | null,
  job: string,
];
/** Days are counted back from today. */
const LINES: readonly Line[] = [
  ['Alternator', 0, 6500, 24, 20, null, null, 'Silver hatchback'],
  ['Brake caliper', 0, 5400, 26, 5, null, null, 'Plumber van'],
  ['Starter', 1, 4200, 9, 8, null, null, ''],
  ['Steering rack', 1, 12500, 6, null, null, null, 'Blue pickup'],
  ['Battery', 2, 1800, 3, null, null, null, ''],
  ['Turbocharger', 1, 22000, 40, 38, 19, null, 'Delivery van'],
  ['A/C compressor', 0, 7500, 21, 20, 12, null, ''],
  ['Alternator', 1, 6500, 70, 66, 60, 6500, ''],
  ['Brake caliper', 0, 5400, 95, 92, 90, 4000, ''],
];

export function demoShop(today: Day): Shop {
  const ago = (days: number): Day => plus(today, -days);
  const suppliers = [
    { id: 'demo-s0', name: 'Eastgate Parts', windowDays: 30, note: '' },
    { id: 'demo-s1', name: 'Millbrook Auto Supply', windowDays: 45, note: '' },
    { id: 'demo-s2', name: 'Corner Battery', windowDays: null, note: '' },
  ];
  const cores = LINES.map((line, i): Core => {
    const [part, s, charge, bought, pulled, returned, credited, job] = line;
    const supplier = suppliers[s];
    const window = supplier?.windowDays ?? null;
    return {
      id: `demo-c${i}`,
      supplierId: supplier?.id ?? '',
      part,
      job,
      receipt: String(48210 + i * 37),
      charge,
      bought: ago(bought),
      returnBy: window === null ? null : plus(ago(bought), window),
      loggedAt: i,
      pulled: pulled === null ? null : ago(pulled),
      returned: returned === null ? null : ago(returned),
      reference: '',
      end:
        credited === null
          ? null
          : { kind: 'credited', day: ago((returned ?? 0) - 12), amount: credited },
    };
  });
  return { suppliers, cores };
}
