export const TODAY = '2026-12-05';
export const settings = { businessName: 'Maple Tutoring', currency: 'USD', fiscalStartMonth: 1, setupDone: true };
export const categories = [{ id: 'cat-sales', name: 'Sales' }, { id: 'cat-supplies', name: 'Supplies' }];
export const rates = [{ id: 'r1', name: 'Standard', bps: 2000 }, { id: 'r2', name: 'Reduced', bps: 825 }];

export function entry(over = {}) {
  return {
    id: 'e1', number: 1, date: '2026-10-05', kind: 'income', description: 'Tutoring', categoryId: 'cat-sales', amountMinor: 12000,
    taxBps: 2000, taxMode: 'includes', method: 'Cash', note: '', status: 'active', voided: null, adjustsId: null, ...over,
  };
}

/** The quarter starting 2026-10-01 used across the tests, plus one earlier entry in Q3. */
export function ledger() {
  return [
    entry({ id: 'eA', number: 1, date: '2026-10-05' }),
    entry({ id: 'eB', number: 2, date: '2026-10-06', kind: 'expense', description: 'Books', categoryId: 'cat-supplies', amountMinor: 6000, taxMode: 'excludes' }),
    entry({ id: 'eC', number: 3, date: '2026-10-07', amountMinor: 1000, taxBps: 825 }),
    entry({ id: 'eD', number: 4, date: '2026-10-08', kind: 'expense', description: 'Fuel', categoryId: 'cat-supplies', amountMinor: 3300, taxBps: 0 }),
    entry({ id: 'eE', number: 5, date: '2026-10-09', amountMinor: 5000, status: 'void', voided: { on: '2026-10-10', reason: 'Duplicate' } }),
    entry({ id: 'eF', number: 6, date: '2026-09-30', kind: 'expense', description: 'Stamps', categoryId: 'cat-supplies', amountMinor: 100, taxBps: 0 }),
  ];
}

export function fullData() {
  return {
    settings, counters: { nextEntry: 10 }, rates, categories, entries: ledger(),
    quarterEvents: [
      { id: 'q1', quarterStart: '2026-07-01', kind: 'closed', on: '2026-10-02', reason: '' },
    ],
  };
}
