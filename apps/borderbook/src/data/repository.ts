import {
  assertIntegrity, describeTrip, findTripConflict, makeAccount, makeEntry, makeRate, makeRule, makeSettings, makeTrip, DEFAULT_SETTINGS,
  type Account, type BackupData, type BalanceEntry, type DateKey, type Rate, type Rule, type Settings, type Trip,
} from '../domain/index.ts';
import { forgetDB, getDB, type Txn } from './db';
import {
  insertAccount, insertEntry, insertRate, insertRule, insertTrip, toAccount, toEntry, toRate, toRule, toSettings, toTrip, writeSettings,
  type AccountRow, type EntryRow, type RateRow, type RuleRow, type SettingsRow, type TripRow,
} from './rows';

export type Records = BackupData;

export async function loadAll(): Promise<Records> {
  const db = await getDB();
  const [settings, rules, places, trips, accounts, entries, rates] = await Promise.all([
    db.getFirstAsync<SettingsRow>('SELECT near_days, home_currency, threshold_minor, setup_done FROM settings WHERE id = 1'),
    db.getAllAsync<RuleRow>('SELECT * FROM rules ORDER BY position, id'),
    db.getAllAsync<{ rule_id: string; place: string }>('SELECT rule_id, place FROM rule_places ORDER BY rule_id, place'),
    db.getAllAsync<TripRow>('SELECT id, place, entry, exit, note, planned FROM trips ORDER BY entry DESC, id'),
    db.getAllAsync<AccountRow>('SELECT id, label, currency FROM accounts ORDER BY label COLLATE NOCASE, id'),
    db.getAllAsync<EntryRow>('SELECT id, account_id, date, balance_minor FROM entries ORDER BY date, id'),
    db.getAllAsync<RateRow>('SELECT year, currency, rate_micros FROM rates ORDER BY year DESC, currency'),
  ]);
  const byRule = new Map<string, string[]>();
  for (const p of places) byRule.set(p.rule_id, [...(byRule.get(p.rule_id) ?? []), p.place]);
  return {
    settings: settings ? toSettings(settings) : DEFAULT_SETTINGS,
    rules: rules.map((r) => toRule(r, byRule.get(r.id) ?? [])),
    trips: trips.map(toTrip),
    accounts: accounts.map(toAccount),
    entries: entries.map(toEntry),
    rates: rates.map(toRate),
  };
}

async function readSettings(txn: Txn): Promise<Settings> {
  const row = await txn.getFirstAsync<SettingsRow>('SELECT near_days, home_currency, threshold_minor, setup_done FROM settings WHERE id = 1');
  return row ? toSettings(row) : DEFAULT_SETTINGS;
}

async function rateCount(txn: Txn): Promise<number> {
  const row = await txn.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM rates');
  return row?.n ?? 0;
}

/** Returns the stored (normalised) settings. The home currency is fixed while rates or a threshold exist. */
export async function saveSettings(input: Settings): Promise<Settings> {
  const s = makeSettings(input);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const current = await readSettings(txn);
    if (s.homeCurrency !== current.homeCurrency && ((await rateCount(txn)) > 0 || s.thresholdMinor !== null)) {
      throw new RangeError('Remove your rates and threshold before changing the home currency. Amounts are never mixed across currencies.');
    }
    await writeSettings(txn, s);
  });
  return s;
}

/** Saves a trip after checking the stored trips for an overlap in the same place. Planned and taken cannot be switched here. */
export async function saveTrip(input: Trip, today: DateKey): Promise<Trip> {
  const t = makeTrip(input, today);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const stored = await txn.getFirstAsync<TripRow>('SELECT id, place, entry, exit, note, planned FROM trips WHERE id = ?', [t.id]);
    if (stored && (stored.planned === 1) !== t.planned) throw new RangeError('A planned trip becomes a taken trip with Mark taken');
    const others = (await txn.getAllAsync<TripRow>('SELECT id, place, entry, exit, note, planned FROM trips WHERE place = ?', [t.place])).map(toTrip);
    const clash = findTripConflict(t, others);
    if (clash) throw new RangeError(`This overlaps your trip to ${describeTrip(clash)}`);
    await insertTrip(txn, t);
  });
  return t;
}

export async function deleteTrip(id: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => { await txn.runAsync('DELETE FROM trips WHERE id = ?', [id]); });
}

/** Turns a planned trip into a taken one. The transition is checked against the stored row, then the overlap is rechecked. */
export async function markTaken(id: string, today: DateKey): Promise<Trip> {
  const db = await getDB();
  let result: Trip | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<TripRow>('SELECT id, place, entry, exit, note, planned FROM trips WHERE id = ?', [id]);
    if (!row) throw new RangeError('That trip is no longer in your records');
    if (row.planned !== 1) throw new RangeError('That trip is already marked as taken');
    const taken = makeTrip({ ...toTrip(row), planned: false }, today);
    const others = (await txn.getAllAsync<TripRow>('SELECT id, place, entry, exit, note, planned FROM trips WHERE place = ?', [taken.place])).map(toTrip);
    const clash = findTripConflict(taken, others);
    if (clash) throw new RangeError(`This overlaps your trip to ${describeTrip(clash)}`);
    await insertTrip(txn, taken);
    result = taken;
  });
  if (!result) throw new RangeError('That trip could not be updated');
  return result;
}

export async function saveRule(input: Rule): Promise<Rule> {
  const r = makeRule(input);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const stored = await txn.getFirstAsync<{ position: number }>('SELECT position FROM rules WHERE id = ?', [r.id]);
    const last = await txn.getFirstAsync<{ p: number | null }>('SELECT MAX(position) AS p FROM rules');
    await insertRule(txn, r, stored?.position ?? (last?.p ?? -1) + 1);
  });
  return r;
}

export async function deleteRule(id: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM rule_places WHERE rule_id = ?', [id]);
    await txn.runAsync('DELETE FROM rules WHERE id = ?', [id]);
  });
}

export async function saveAccount(input: Account): Promise<Account> {
  const a = makeAccount(input);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const stored = await txn.getFirstAsync<{ currency: string }>('SELECT currency FROM accounts WHERE id = ?', [a.id]);
    if (stored && stored.currency !== a.currency) {
      const held = await txn.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM entries WHERE account_id = ?', [a.id]);
      if ((held?.n ?? 0) > 0) throw new RangeError('The currency cannot change once balances are entered. Add a new account instead.');
    }
    await insertAccount(txn, a);
  });
  return a;
}

/** Deletes the account and its balance entries. Callers must confirm with the user first. */
export async function deleteAccount(id: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM entries WHERE account_id = ?', [id]);
    await txn.runAsync('DELETE FROM accounts WHERE id = ?', [id]);
  });
}

/** One balance per account and date: a second entry for the same date replaces the first. */
export async function saveEntry(input: BalanceEntry): Promise<BalanceEntry> {
  const e = makeEntry(input);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const account = await txn.getFirstAsync<{ id: string }>('SELECT id FROM accounts WHERE id = ?', [e.accountId]);
    if (!account) throw new RangeError('That account is no longer in your records');
    await txn.runAsync('DELETE FROM entries WHERE account_id = ? AND date = ? AND id <> ?', [e.accountId, e.date, e.id]);
    await insertEntry(txn, e);
  });
  return e;
}

export async function deleteEntry(id: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => { await txn.runAsync('DELETE FROM entries WHERE id = ?', [id]); });
}

export async function saveRate(input: Rate): Promise<Rate> {
  const r = makeRate(input);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    if (r.currency === (await readSettings(txn)).homeCurrency) throw new RangeError('The home currency needs no rate');
    await insertRate(txn, r);
  });
  return r;
}

export async function deleteRate(year: number, currency: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => { await txn.runAsync('DELETE FROM rates WHERE year = ? AND currency = ?', [year, currency]); });
}

async function clearAll(txn: Txn): Promise<void> {
  for (const table of ['entries', 'accounts', 'rates', 'rule_places', 'rules', 'trips', 'settings']) await txn.runAsync(`DELETE FROM ${table}`);
}

/** Replaces everything with a validated backup in one transaction. Call only after the owner has confirmed. */
export async function replaceAll(data: BackupData): Promise<void> {
  assertIntegrity(data);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await clearAll(txn);
    await writeSettings(txn, data.settings);
    for (const [i, r] of data.rules.entries()) await insertRule(txn, r, i);
    for (const t of data.trips) await insertTrip(txn, t);
    for (const a of data.accounts) await insertAccount(txn, a);
    for (const e of data.entries) await insertEntry(txn, e);
    for (const r of data.rates) await insertRate(txn, r);
  });
}

export async function deleteAllData(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(clearAll);
}

/** A raw table dump for when records cannot be opened. It is for safekeeping, not for restoring. */
export async function dumpRawRows(): Promise<string> {
  const db = await getDB();
  const out: Record<string, unknown[]> = {};
  for (const table of ['settings', 'rules', 'rule_places', 'trips', 'accounts', 'entries', 'rates']) {
    out[table] = await db.getAllAsync(`SELECT * FROM ${table}`);
  }
  return JSON.stringify(out, null, 2);
}

/** Drops every table and recreates them empty. Used only from the recovery screen after two confirmations. */
export async function resetDatabase(): Promise<void> {
  const db = await getDB();
  await db.execAsync(`
    PRAGMA foreign_keys = OFF;
    DROP TABLE IF EXISTS entries; DROP TABLE IF EXISTS accounts; DROP TABLE IF EXISTS rates; DROP TABLE IF EXISTS rule_places;
    DROP TABLE IF EXISTS rules; DROP TABLE IF EXISTS trips; DROP TABLE IF EXISTS settings; DROP TABLE IF EXISTS preferences;
  `);
  await db.closeAsync();
  forgetDB();
  await getDB();
}
