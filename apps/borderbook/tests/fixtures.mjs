export const TODAY = '2026-12-05';
let n = 0;
export const id = (p = 'x') => `${p}_${++n}`;

export const trip = (place, entry, exit, extra = {}) => ({ id: id('t'), place, entry, exit, note: '', planned: false, ...extra });
export const rule = (extra = {}) => ({
  id: id('r'), name: 'Rule', places: ['FR'], limitDays: 90, window: { type: 'ROLLING', days: 180 }, travelMode: 'BOTH', ...extra,
});

export const settings = (extra = {}) => ({ nearDays: 14, homeCurrency: 'USD', thresholdMinor: null, setupDone: true, ...extra });

export function fullData() {
  return {
    settings: settings({ thresholdMinor: 1_000_000 }),
    rules: [
      { id: 'r1', name: 'Rule A', places: ['ES', 'FR'], limitDays: 90, window: { type: 'ROLLING', days: 180 }, travelMode: 'BOTH' },
      { id: 'r2', name: 'Year rule', places: ['PT'], limitDays: 183, window: { type: 'CALENDAR_YEAR' }, travelMode: 'ARRIVAL' },
      { id: 'r3', name: 'Fixed', places: ['DE'], limitDays: 30, window: { type: 'FIXED', start: '2026-01-01', end: '2026-06-30' }, travelMode: 'NEITHER' },
    ],
    trips: [
      { id: 't1', place: 'FR', entry: '2026-03-01', exit: '2026-03-10', note: '=HYPERLINK("x")', planned: false },
      { id: 't2', place: 'ES', entry: '2026-03-10', exit: '2026-03-15', note: '', planned: false },
      { id: 't3', place: 'PT', entry: '2026-11-20', exit: null, note: 'home base', planned: false },
      { id: 't4', place: 'DE', entry: '2027-02-01', exit: '2027-02-05', note: '', planned: true },
    ],
    accounts: [
      { id: 'a1', label: 'Everyday', currency: 'USD' },
      { id: 'a2', label: 'Euro savings', currency: 'EUR' },
    ],
    entries: [
      { id: 'e1', accountId: 'a1', date: '2026-01-15', balanceMinor: 100_000 },
      { id: 'e2', accountId: 'a1', date: '2026-03-03', balanceMinor: 250_000 },
      { id: 'e3', accountId: 'a2', date: '2026-05-01', balanceMinor: 1_234_567 },
    ],
    rates: [{ year: 2026, currency: 'EUR', rateMicros: 1_084_200 }],
  };
}
