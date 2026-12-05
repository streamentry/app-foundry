import type { Account, BalanceEntry, Rate, Rule, RuleWindow, Settings, TravelMode, Trip } from '../domain/index.ts';
import type { Txn } from './db';

export interface SettingsRow { near_days: number; home_currency: string; threshold_minor: number | null; setup_done: number }
export interface RuleRow {
  id: string; name: string; limit_days: number; window_type: string; window_days: number | null;
  window_start: string | null; window_end: string | null; travel_mode: string; position: number;
}
export interface TripRow { id: string; place: string; entry: string; exit: string | null; note: string; planned: number }
export interface AccountRow { id: string; label: string; currency: string }
export interface EntryRow { id: string; account_id: string; date: string; balance_minor: number }
export interface RateRow { year: number; currency: string; rate_micros: number }

export const toSettings = (r: SettingsRow): Settings => ({
  nearDays: r.near_days, homeCurrency: r.home_currency, thresholdMinor: r.threshold_minor, setupDone: r.setup_done === 1,
});

function toWindow(r: RuleRow): RuleWindow {
  if (r.window_type === 'ROLLING') return { type: 'ROLLING', days: r.window_days ?? 0 };
  if (r.window_type === 'FIXED') return { type: 'FIXED', start: r.window_start ?? '', end: r.window_end ?? '' };
  return { type: 'CALENDAR_YEAR' };
}

export const toRule = (r: RuleRow, places: readonly string[]): Rule => ({
  id: r.id, name: r.name, places, limitDays: r.limit_days, window: toWindow(r), travelMode: r.travel_mode as TravelMode,
});
export const toTrip = (r: TripRow): Trip => ({ id: r.id, place: r.place, entry: r.entry, exit: r.exit, note: r.note, planned: r.planned === 1 });
export const toAccount = (r: AccountRow): Account => ({ id: r.id, label: r.label, currency: r.currency });
export const toEntry = (r: EntryRow): BalanceEntry => ({ id: r.id, accountId: r.account_id, date: r.date, balanceMinor: r.balance_minor });
export const toRate = (r: RateRow): Rate => ({ year: r.year, currency: r.currency, rateMicros: r.rate_micros });

export async function writeSettings(txn: Txn, s: Settings): Promise<void> {
  await txn.runAsync(
    'INSERT OR REPLACE INTO settings (id, near_days, home_currency, threshold_minor, setup_done) VALUES (1, ?, ?, ?, ?)',
    [s.nearDays, s.homeCurrency, s.thresholdMinor, s.setupDone ? 1 : 0],
  );
}

export async function insertTrip(txn: Txn, t: Trip): Promise<void> {
  await txn.runAsync(
    'INSERT OR REPLACE INTO trips (id, place, entry, exit, note, planned) VALUES (?, ?, ?, ?, ?, ?)',
    [t.id, t.place, t.entry, t.exit, t.note, t.planned ? 1 : 0],
  );
}

export async function insertRule(txn: Txn, r: Rule, position: number): Promise<void> {
  const w = r.window;
  await txn.runAsync(
    `INSERT OR REPLACE INTO rules (id, name, limit_days, window_type, window_days, window_start, window_end, travel_mode, position)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [r.id, r.name, r.limitDays, w.type, w.type === 'ROLLING' ? w.days : null, w.type === 'FIXED' ? w.start : null, w.type === 'FIXED' ? w.end : null, r.travelMode, position],
  );
  await txn.runAsync('DELETE FROM rule_places WHERE rule_id = ?', [r.id]);
  for (const place of r.places) await txn.runAsync('INSERT INTO rule_places (rule_id, place) VALUES (?, ?)', [r.id, place]);
}

export async function insertAccount(txn: Txn, a: Account): Promise<void> {
  await txn.runAsync('INSERT OR REPLACE INTO accounts (id, label, currency) VALUES (?, ?, ?)', [a.id, a.label, a.currency]);
}

export async function insertEntry(txn: Txn, e: BalanceEntry): Promise<void> {
  await txn.runAsync('INSERT OR REPLACE INTO entries (id, account_id, date, balance_minor) VALUES (?, ?, ?, ?)', [e.id, e.accountId, e.date, e.balanceMinor]);
}

export async function insertRate(txn: Txn, r: Rate): Promise<void> {
  await txn.runAsync('INSERT OR REPLACE INTO rates (year, currency, rate_micros) VALUES (?, ?, ?)', [r.year, r.currency, r.rateMicros]);
}
