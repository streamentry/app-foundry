import { addDays, type Day } from './days.ts';
import type { Line, LineKind, Test } from './types.ts';

/** Made-up tests for store pictures (EXPO_PUBLIC_DEMO_SEED=1). They never reach a real book. */
type Row = readonly [kind: LineKind, name: string, weight: number, price: number | null];
type Piece = Pick<Test, 'item' | 'supplier' | 'weight' | 'cost'> & {
  readonly ago: number;
  readonly open?: boolean;
  readonly rows: readonly Row[];
};

const PIECES: readonly Piece[] = [
  {
    item: 'Beef forequarter',
    supplier: 'Hollis Farm',
    weight: 24_600,
    cost: 19_680,
    ago: 0,
    open: true,
    rows: [
      ['cut', 'Chuck', 8_250, 1_450],
      ['cut', 'Brisket', 3_900, 1_290],
      ['byproduct', 'Trim', 2_850, 650],
      ['byproduct', 'Bone', 3_180, 150],
      ['waste', 'Waste', 640, null],
    ],
  },
  ...[
    { ago: 6, weight: 10_000, cost: 8_000, roast: 5_000, supplier: 'Marsh & Son' },
    { ago: 41, weight: 9_800, cost: 7_448, roast: 5_120, supplier: 'Hollis Farm' },
    { ago: 83, weight: 10_450, cost: 7_942, roast: 5_330, supplier: 'Hollis Farm' },
  ].map(({ ago, weight, cost, roast, supplier }): Piece => ({
    item: 'Lamb shoulder',
    supplier,
    weight,
    cost,
    ago,
    rows: [
      ['cut', 'Rolled roast', roast, 1_450],
      ['cut', 'Dice', 2_000, 1_080],
      ['byproduct', 'Bone', 1_500, 200],
      ['waste', 'Waste', 1_000, null],
    ],
  })),
  {
    item: 'Pork loin',
    supplier: 'Marsh & Son',
    weight: 12_200,
    cost: 6_710,
    ago: 12,
    rows: [
      ['cut', 'Chops', 7_900, 1_150],
      ['cut', 'Fillet', 850, 1_690],
      ['byproduct', 'Back fat', 1_700, 180],
      ['byproduct', 'Bone', 1_450, 0],
      ['waste', 'Waste', 180, null],
    ],
  },
];

export const sampleTests = (today: Day): Test[] =>
  PIECES.map(({ ago, open = false, rows, ...piece }, i) => {
    const date = addDays(today, -ago);
    return {
      ...piece,
      id: `sample-${i}`,
      date,
      unit: 'kg',
      money: { symbol: '£', decimals: 2 },
      status: open ? 'open' : 'closed',
      closedOn: open ? null : date,
      touchedOn: date,
      note: '',
      lines: rows.map(([kind, name, weight, price], n): Line => ({
        id: `sample-${i}-${n}`,
        kind,
        name,
        weight,
        price,
      })),
      createdAt: i,
    };
  });
