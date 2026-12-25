import {
  credit,
  EMPTY_SHOP,
  handOver,
  lose,
  pull,
  saveCore,
  saveSupplier,
} from '../../src/logic/shop.ts';

export const TODAY = '2026-12-25';
export const COIN = { symbol: '$', places: 2 };

/** Unwraps a result; a refusal here is a mistake in the test itself. */
export const must = (result) => {
  if (!result.ok) throw new Error(`refused: ${result.fault}`);
  return result.shop;
};

export const supplier = (over = {}) => ({
  id: 'north',
  name: 'Northside Parts',
  windowDays: 30,
  note: '',
  ...over,
});

export const draft = (over = {}) => ({
  id: 'alt',
  supplierId: 'north',
  part: 'Alternator',
  job: '',
  receipt: '4471',
  charge: 4500,
  bought: '2026-12-01',
  returnBy: '2026-12-31',
  loggedAt: 1,
  ...over,
});

export const twoSuppliers = () =>
  must(
    saveSupplier(
      must(saveSupplier(EMPTY_SHOP, supplier())),
      supplier({ id: 'mill', name: 'Mill Road Auto', windowDays: null }),
    ),
  );

/** alt on the job, sta in the van, cal in the van for Mill Road, rac handed over, tur credited short, bat lost. */
export function busyShop() {
  let s = twoSuppliers();
  const add = (over) => {
    s = must(saveCore(s, draft(over), 'job', TODAY));
  };
  add({});
  add({
    id: 'sta',
    part: 'Starter',
    charge: 3000,
    returnBy: '2026-12-20',
    receipt: '4480',
    job: 'White van, Ortiz',
  });
  add({
    id: 'cal',
    part: 'Brake caliper',
    charge: 6050,
    returnBy: null,
    receipt: '',
    supplierId: 'mill',
  });
  add({
    id: 'rac',
    part: 'Steering rack',
    charge: 12000,
    bought: '2026-11-10',
    returnBy: '2026-12-10',
  });
  add({ id: 'tur', part: 'Turbo', charge: 20000, bought: '2026-10-01', returnBy: '2026-10-31' });
  add({ id: 'bat', part: 'Battery', charge: 1800, bought: '2025-11-01', returnBy: '2025-12-01' });
  s = must(pull(s, 'sta', '2026-12-18', TODAY));
  s = must(pull(s, 'cal', '2026-12-22', TODAY));
  s = must(pull(s, 'rac', '2026-11-12', TODAY));
  s = must(handOver(s, ['rac'], '2026-12-02', 'CR-88', TODAY));
  s = must(pull(s, 'tur', '2026-10-02', TODAY));
  s = must(handOver(s, ['tur'], '2026-10-05', '', TODAY));
  s = must(credit(s, 'tur', 15000, '2026-10-20', TODAY));
  s = must(lose(s, 'bat', 'late', '', '2025-12-15', TODAY));
  return s;
}
export const find = (shop, id) => shop.cores.find((c) => c.id === id);
