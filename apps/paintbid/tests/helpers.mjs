import { createQuote, makeRoom, acceptQuote, declineQuote, sendQuote } from '../src/domain/index.ts';

export const TODAY = '2026-12-06';
const on = (coats) => ({ on: true, coats });
const off = { on: false, coats: 1 };

/** 12 x 10 x 8 ft room, 1 door (21 ft2) and 2 windows (15 ft2) deducted. Hand totals are in the tests. */
export const room = (extra = {}) => makeRoom({
  id: 'r1', name: 'Living room', lengthH: 1200, widthH: 1000, heightH: 800,
  surfaces: { walls: on(2), ceiling: on(1), trim: on(2), doors: on(1), windows: on(1) },
  trimLengthH: null, doorCount: 2, windowCount: 2, laborMinutes: 90,
  openings: [
    { id: 'o1', label: 'Door', count: 1, areaHundredths: 2100 },
    { id: 'o2', label: 'Window', count: 2, areaHundredths: 1500 },
  ],
  ...extra,
});

export const RATES = { wallsMinor: 55, ceilingMinor: 60, trimMinor: 125, doorMinor: 4500, windowMinor: 3000 };
export const PAINT = { coverageHundredths: 35_000, containerPriceMinor: 3850, markupBps: 1000 };

export const input = (extra = {}) => ({
  id: 'q-a', customerName: 'R. Alvarez', phone: '555 0100', address: '12 Maple St', currency: 'USD', unit: 'ft',
  discountMinor: 10_000, taxBps: 825, laborMode: false, hourlyRateMinor: 5500, rates: RATES, paint: PAINT, rooms: [room()], ...extra,
});

export const draft = (extra = {}, number = 1) => createQuote('PB', number, input(extra), TODAY);
export const sent = (extra = {}) => sendQuote(draft(extra), TODAY);
export const acceptance = { name: 'R. Alvarez', acceptedOn: TODAY, method: 'inPerson', note: 'On site' };
export const accepted = (extra = {}) => acceptQuote(sent(extra), acceptance);
export const declined = (extra = {}) => declineQuote(sent(extra), TODAY, 'Too high');
export { off };
