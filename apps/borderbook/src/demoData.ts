/**
 * Fictional records for store screenshots. Built only with the app's own pure domain builders, so every entry is valid,
 * and never written to SQLite. Every trip is placed relative to `today`, so the rules read the same whenever it is opened.
 */
import {
  addDays, DEFAULT_SETTINGS, makeAccount, makeEntry, makeRate, makeRule, makeSettings, makeTrip, yearOf,
  type Account, type BalanceEntry, type DateKey, type Rate, type Rule, type Settings, type Trip,
} from './domain/index.ts';
import type { Records } from './data/repository';

/** The day `days` before today. */
const ago = (today: DateKey, days: number): DateKey => addDays(today, -days);

/** A real trip (or a planned one) checked by the app's own trip validator. */
function trip(today: DateKey, id: string, place: string, entry: DateKey, exit: DateKey | null, note: string, planned = false): Trip {
  return makeTrip({ id, place, entry, exit, note, planned }, today);
}

export function demoRecords(today: DateKey): Records {
  const year = yearOf(today);
  const settings: Settings = makeSettings({ ...DEFAULT_SETTINGS, homeCurrency: 'GBP', thresholdMinor: 3_000_000, setupDone: true });

  const rules: Rule[] = [
    makeRule({
      id: 'demo-r1', name: 'Europe 90 in 180', places: ['ES', 'FR', 'IT', 'NL', 'PT'], limitDays: 90,
      window: { type: 'ROLLING', days: 180 }, travelMode: 'BOTH',
    }),
    makeRule({ id: 'demo-r2', name: 'Thailand visit', places: ['TH'], limitDays: 60, window: { type: 'CALENDAR_YEAR' }, travelMode: 'BOTH' }),
    makeRule({ id: 'demo-r3', name: 'Home days', places: ['GB'], limitDays: 183, window: { type: 'CALENDAR_YEAR' }, travelMode: 'BOTH' }),
  ];

  // Schengen days inside the 180-day window total 81 of 90 (9 left, so "Near limit"). The Valencia trip falls outside it.
  const trips: Trip[] = [
    trip(today, 'demo-t1', 'GB', ago(today, 300), ago(today, 290), 'Family visit'),
    trip(today, 'demo-t2', 'TH', ago(today, 260), ago(today, 232), 'Chiang Mai'),
    trip(today, 'demo-t3', 'ES', ago(today, 190), ago(today, 181), 'Valencia'),
    trip(today, 'demo-t4', 'FR', ago(today, 160), ago(today, 151), 'Lyon'),
    trip(today, 'demo-t5', 'PT', ago(today, 120), ago(today, 110), 'Porto'),
    trip(today, 'demo-t6', 'ES', ago(today, 150), ago(today, 141), 'Seville'),
    trip(today, 'demo-t7', 'FR', ago(today, 100), ago(today, 96), 'Paris'),
    trip(today, 'demo-t8', 'ES', ago(today, 75), ago(today, 64), 'Madrid'),
    trip(today, 'demo-t9', 'FR', ago(today, 60), ago(today, 55), 'Bordeaux'),
    trip(today, 'demo-t10', 'FR', ago(today, 40), ago(today, 34), 'Paris weekend'),
    trip(today, 'demo-t11', 'PT', ago(today, 20), ago(today, 8), 'Lisbon'),
    trip(today, 'demo-t12', 'PT', ago(today, 6), null, 'Lisbon flat'),
    trip(today, 'demo-t13', 'ES', addDays(today, 20), addDays(today, 29), 'Valencia, booked', true),
  ];

  const accounts: Account[] = [
    makeAccount({ id: 'demo-a1', label: 'Lisbon current', currency: 'EUR' }),
    makeAccount({ id: 'demo-a2', label: 'Bangkok savings', currency: 'THB' }),
  ];

  const entries: BalanceEntry[] = [
    makeEntry({ id: 'demo-e1', accountId: 'demo-a1', date: `${year}-01-31`, balanceMinor: 281_055 }),
    makeEntry({ id: 'demo-e2', accountId: 'demo-a1', date: `${year}-03-31`, balanceMinor: 364_020 }),
    makeEntry({ id: 'demo-e3', accountId: 'demo-a1', date: `${year}-05-31`, balanceMinor: 401_575 }),
    makeEntry({ id: 'demo-e4', accountId: 'demo-a1', date: `${year}-07-31`, balanceMinor: 398_010 }),
    makeEntry({ id: 'demo-e5', accountId: 'demo-a2', date: `${year}-01-31`, balanceMinor: 81_240_000 }),
    makeEntry({ id: 'demo-e6', accountId: 'demo-a2', date: `${year}-03-31`, balanceMinor: 95_815_000 }),
    makeEntry({ id: 'demo-e7', accountId: 'demo-a2', date: `${year}-05-31`, balanceMinor: 104_690_000 }),
    makeEntry({ id: 'demo-e8', accountId: 'demo-a2', date: `${year}-07-31`, balanceMinor: 110_235_000 }),
  ];

  // Rate micro-units: one unit of the foreign currency in GBP, times 1,000,000.
  const rates: Rate[] = [
    makeRate({ year, currency: 'EUR', rateMicros: 850_000 }),
    makeRate({ year, currency: 'THB', rateMicros: 22_000 }),
  ];

  return { settings, rules, trips, accounts, entries, rates };
}
