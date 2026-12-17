/**
 * Fictional quotes used only for store screenshots. Built with the app's own validators and never written to SQLite.
 */
import {
  acceptQuote, createQuote, dateKey, fromDateKey, makeRoom, makeSettings, sendQuote, DEFAULT_SETTINGS,
  type DateKey, type Quote, type Room, type Settings, type Tombstone,
} from './domain/index.ts';

export const DEMO_QUOTE_ID = 'demo-q-4';

const shift = (key: DateKey, days: number): DateKey => dateKey(new Date(fromDateKey(key).getTime() + days * 86_400_000));
const on = (coats: number) => ({ on: true, coats });
const off = { on: false, coats: 1 };

const RATES = { wallsMinor: 65, ceilingMinor: 70, trimMinor: 150, doorMinor: 4500, windowMinor: 3500 };
const PAINT = { coverageHundredths: 35_000, containerPriceMinor: 4200, markupBps: 1000 };

function room(id: string, name: string, l: number, w: number, h: number, doors: number, windows: number, ceiling = true): Room {
  return makeRoom({
    id, name, lengthH: l, widthH: w, heightH: h,
    surfaces: { walls: on(2), ceiling: ceiling ? on(1) : off, trim: on(2), doors: doors ? on(1) : off, windows: windows ? on(1) : off },
    trimLengthH: null, doorCount: doors, windowCount: windows, laborMinutes: 0,
    openings: [
      ...(doors ? [{ id: `${id}-d`, label: 'Door', count: doors, areaHundredths: 2100 }] : []),
      ...(windows ? [{ id: `${id}-w`, label: 'Window', count: windows, areaHundredths: 1500 }] : []),
    ],
  });
}

const base = (id: string, customerName: string, address: string, rooms: Room[]) => ({
  id, customerName, phone: '555 0142', address, currency: 'USD', unit: 'ft' as const, discountMinor: 0, taxBps: 0,
  laborMode: false, hourlyRateMinor: 0, rates: RATES, paint: PAINT, rooms,
});

export interface DemoRecords {
  readonly quotes: Quote[];
  readonly tombstones: Tombstone[];
  readonly settings: Settings;
}

/** Four quotes (accepted, two sent, one draft) in number order, like the stored list. */
export function demoRecords(today: DateKey): DemoRecords {
  const settings = makeSettings({
    ...DEFAULT_SETTINGS, businessName: 'Brightline Painting', businessPhone: '555 0100', prefix: 'PB',
    terms: 'Quote valid for 30 days.', rates: RATES, paint: PAINT, setupDone: true,
  });
  const q1 = acceptQuote(sendQuote(createQuote('PB', 1, base('demo-q-1', 'Dana Whitfield', '48 Orchard Lane', [
    room('demo-r-1', 'Living room', 1600, 1300, 800, 1, 2),
    room('demo-r-2', 'Hall', 1200, 400, 800, 2, 0),
  ]), shift(today, -21)), shift(today, -19)), { name: 'Dana Whitfield', acceptedOn: shift(today, -17), method: 'inPerson', note: '' });
  const q2 = sendQuote(createQuote('PB', 2, base('demo-q-2', 'Marcus Lee', '7 Cedar Court', [
    room('demo-r-3', 'Kitchen', 1400, 1100, 900, 1, 1),
  ]), shift(today, -9)), shift(today, -8));
  const q3 = sendQuote(createQuote('PB', 3, base('demo-q-3', 'Priya Natarajan', '210 Harbor Street', [
    room('demo-r-4', 'Bedroom', 1300, 1200, 800, 1, 2),
    room('demo-r-5', 'Bedroom 2', 1100, 1000, 800, 1, 1),
  ]), shift(today, -4)), shift(today, -3));
  const q4 = createQuote('PB', 4, base(DEMO_QUOTE_ID, 'Elena Brooks', '15 Willow Road', [
    room('demo-r-6', 'Living room', 1800, 1400, 900, 1, 3),
    room('demo-r-7', 'Kitchen', 1300, 1100, 900, 1, 1),
    room('demo-r-8', 'Bedroom', 1300, 1200, 800, 1, 2),
    room('demo-r-9', 'Bath', 800, 700, 800, 1, 1),
  ]), today);
  return { quotes: [q1, q2, q3, q4], tombstones: [], settings };
}
