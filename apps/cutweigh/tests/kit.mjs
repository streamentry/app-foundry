/** Tests made by hand, with sums that can be checked on paper. */
export const TODAY = '2026-12-24';
export const POUND = { symbol: '£', decimals: 2 };

let n = 0;
export const line = (kind, name, weight, price = kind === 'byproduct' ? 0 : null, over = {}) => ({
  id: `l${(n += 1)}`,
  kind,
  name,
  weight,
  price,
  ...over,
});

export const test1 = (over = {}) => ({
  id: 't1',
  item: 'Lamb shoulder',
  supplier: '',
  date: TODAY,
  weight: 10_000,
  cost: 8_000,
  unit: 'kg',
  money: POUND,
  status: 'open',
  closedOn: null,
  touchedOn: TODAY,
  note: '',
  lines: [],
  createdAt: 1,
  ...over,
});

/**
 * 10 kg for 80.00. Roast 5 kg at 14.50, dice 2 kg at 11.00, bones 1.5 kg at 2.00, waste 1 kg, 0.5 kg left.
 * By weight: (80 - 3) / 7 kg = 11.00. By value: 97.50 at the shelf.
 */
export const shoulder = (over = {}) =>
  test1({
    lines: [
      line('cut', 'Roast', 5_000, 1_450),
      line('cut', 'Dice', 2_000, 1_100),
      line('byproduct', 'Bones', 1_500, 200),
      line('waste', 'Waste', 1_000),
    ],
    ...over,
  });
export const shut = (over = {}) => shoulder({ status: 'closed', closedOn: TODAY, ...over });

export function must(result) {
  if (!result.ok) throw new Error(`refused: ${result.fault ?? result.why}`);
  return result;
}
