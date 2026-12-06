import { assertIntegrity, makeRecipient, makeSettings, type Backup } from '../domain/index.ts';
import { forgetDB, getDB, TABLES, type Txn } from './db';
import { insertBill, insertExpense, insertTask, writeSettings } from './rows';

async function clearTables(txn: Txn): Promise<void> {
  for (const table of TABLES) await txn.runAsync(`DELETE FROM ${table}`);
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  assertIntegrity(backup);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await clearTables(txn);
    await writeSettings(txn, makeSettings(backup.settings));
    let position = 0;
    for (const r of backup.recipients) {
      const person = makeRecipient(r);
      await txn.runAsync('INSERT INTO recipients (id, name, position) VALUES (?, ?, ?)', [person.id, person.name, position]);
      position += 1;
    }
    for (const b of backup.bills) await insertBill(txn, b);
    for (const e of backup.expenses) await insertExpense(txn, e);
    for (const t of backup.tasks) await insertTask(txn, t);
  });
}

/** Removes every record, including the first-run choices. Callers must confirm with the user first (twice). */
export async function deleteAllData(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(clearTables);
}

/** Last-resort copy of every table as JSON when the records cannot be read. Not a restorable backup. */
export async function dumpRawRows(): Promise<string> {
  const db = await getDB();
  const out: Record<string, unknown[]> = {};
  for (const table of TABLES) out[table] = await db.getAllAsync(`SELECT * FROM ${table}`);
  return JSON.stringify({ format: 'careledger-raw-rows', exportedAt: new Date().toISOString(), tables: out }, null, 2);
}

/** Drops every table and starts empty. For an unreadable database, after the owner has had the chance to export a raw copy. */
export async function resetDatabase(): Promise<void> {
  const db = await getDB();
  await db.execAsync(`PRAGMA foreign_keys = OFF; ${TABLES.map((t) => `DROP TABLE IF EXISTS ${t};`).join(' ')}`);
  await db.closeAsync();
  forgetDB();
  await getDB();
}
