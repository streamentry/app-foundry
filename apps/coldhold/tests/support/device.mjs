/**
 * Runs the app's real database code under Node: `expo-sqlite` becomes node:sqlite with the few methods the app uses, and
 * the device parts of `src/i18n` become fixed values. Import this before anything from `src/data/`.
 */
import { register } from 'node:module';
import { DatabaseSync } from 'node:sqlite';

const wrap = (db) => ({
  execAsync: async (sql) => {
    db.exec(sql);
  },
  runAsync: async (sql, params = []) => db.prepare(sql).run(...params),
  getAllAsync: async (sql, params = []) =>
    db
      .prepare(sql)
      .all(...params)
      .map((row) => ({ ...row })),
  getFirstAsync: async (sql, params = []) => {
    const row = db.prepare(sql).get(...params);
    return row ? { ...row } : null;
  },
  withExclusiveTransactionAsync: async (task) => {
    db.exec('BEGIN EXCLUSIVE');
    try {
      await task(wrap(db));
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  },
});

/** The file on the "device". Fill it before the app opens it to test an update from an older version. */
export const device = { db: new DatabaseSync(':memory:'), region: 'US' };
globalThis.coldholdDevice = { open: async () => wrap(device.db), device };

register('./stubs.mjs', import.meta.url);
