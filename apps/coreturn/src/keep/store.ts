import { useSyncExternalStore } from 'react';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { dayOf, isDay, type Day } from '../logic/day.ts';
import { DEMO_PREFS, demoShop } from '../logic/demo.ts';
import { adopt, inspect, readCore, readSupplier, type Inspection } from '../logic/inspect.ts';
import { readPrefs, USUAL, type Prefs } from '../logic/prefs.ts';
import { BLANK, readRecall, type Recall } from '../logic/recall.ts';
import { EMPTY_SHOP, type Shop } from '../logic/shop.ts';

/**
 * One row per supplier and per core. A change writes only the rows that differ, in one transaction, and shows them
 * afterwards. A row that cannot be read is never deleted: it moves to the attic, and only when the owner says so.
 */
const SCHEMA = 1;
const TABLES = { supplier: 'suppliers', core: 'cores' } as const;
type Table = keyof typeof TABLES;
const TABLE_NAMES: readonly Table[] = ['supplier', 'core'];

export type Trouble = 'storage' | 'newer' | 'records';
export type Board = {
  readonly phase: 'opening' | 'ready' | 'broken';
  readonly trouble: Trouble | null;
  /** Unreadable rows, and readable ones beside them, while the board is broken. */
  readonly bad: number;
  readonly sound: number;
  readonly shop: Shop;
  readonly prefs: Prefs;
  readonly prefsLost: boolean;
  readonly recall: Recall;
  /** Day on which a backup was last handed over or opened. */
  readonly copiedOn: Day | null;
  /** Unreadable rows were put away and can still be sent out. */
  readonly attic: boolean;
};
type Change = Partial<Pick<Board, 'shop' | 'prefs' | 'recall' | 'copiedOn'>>;
export type Outcome = 'saved' | 'refused' | 'full';
type Row = { readonly id: string; readonly body: string };

export const isDemo = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

const START: Board = {
  phase: 'opening',
  trouble: null,
  bad: 0,
  sound: 0,
  shop: EMPTY_SHOP,
  prefs: USUAL,
  prefsLost: false,
  recall: BLANK,
  copiedOn: null,
  attic: false,
};
let board: Board = START;
let database: SQLiteDatabase | null = null;
const eyes = new Set<() => void>();

const show = (next: Partial<Board>): void => {
  board = { ...board, ...next };
  eyes.forEach((blink) => blink());
};
export const look = (): Board => board;
const watch = (blink: () => void): (() => void) => {
  eyes.add(blink);
  return () => void eyes.delete(blink);
};
export const useBoard = (): Board => useSyncExternalStore(watch, look);

function connect(): SQLiteDatabase {
  if (database !== null) return database;
  const db = openDatabaseSync('coreturn.db');
  db.execSync(`
    CREATE TABLE IF NOT EXISTS supplier (id TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS core (id TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS note (name TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS attic (n INTEGER PRIMARY KEY, origin TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL);
  `);
  const { user_version: version } = db.getFirstSync<{ user_version: number }>(
    'PRAGMA user_version',
  ) ?? { user_version: 0 };
  if (version === 0) db.execSync(`PRAGMA user_version = ${SCHEMA}`);
  database = db;
  return db;
}

const rowsOf = (db: SQLiteDatabase, table: Table): readonly Row[] =>
  db.getAllSync<Row>(`SELECT id, body FROM ${table}`);

/** The record in a row, or null when it is no JSON or names itself differently from its row. */
function parse({ id, body }: Row): unknown {
  try {
    const v: unknown = JSON.parse(body);
    return typeof v === 'object' && v !== null && (v as { id?: unknown }).id === id ? v : null;
  } catch {
    return null;
  }
}

function readNotes(db: SQLiteDatabase): Pick<Board, 'prefs' | 'prefsLost' | 'recall' | 'copiedOn'> {
  const notes = new Map(
    db
      .getAllSync<{ name: string; body: string }>('SELECT name, body FROM note')
      .map((n) => [n.name, n.body]),
  );
  const saved = notes.get('prefs');
  const prefs = saved === undefined ? USUAL : readPrefs(parseNote(saved));
  const copied = parseNote(notes.get('copiedOn') ?? 'null');
  return {
    prefs: prefs ?? USUAL,
    prefsLost: prefs === null,
    recall: readRecall(notes.get('recall') ?? null),
    copiedOn: isDay(copied) ? copied : null,
  };
}
function parseNote(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

type Stock = {
  readonly found: Inspection;
  /** Rows that hold no record the app can read. */
  readonly spoiled: readonly (Row & { readonly origin: Table })[];
};
function takeStock(db: SQLiteDatabase): Stock {
  const rows = { supplier: rowsOf(db, 'supplier'), core: rowsOf(db, 'core') };
  const found = inspect(rows.supplier.map(parse), rows.core.map(parse));
  const sound = {
    supplier: found.shop.suppliers,
    core: [...found.shop.cores, ...found.orphans],
  };
  const spoiled = TABLE_NAMES.flatMap((origin) => {
    const known = new Set(sound[origin].map((record) => record.id));
    return rows[origin].filter((row) => !known.has(row.id)).map((row) => ({ ...row, origin }));
  });
  return { found, spoiled };
}

/** Reads and changes nothing. `again` also lets go of the connection, for a phone that would not open it before. */
export function open(again = false): void {
  if (isDemo) {
    show({
      phase: 'ready',
      shop: demoShop(dayOf(new Date())),
      prefs: DEMO_PREFS,
      // No question about nudges in the pictures.
      recall: { ...BLANK, answer: 'no' },
    });
    return;
  }
  if (again) database = null;
  const broken = (trouble: Trouble, bad = 0, sound = 0): void =>
    show({ ...START, phase: 'broken', trouble, bad, sound });
  try {
    const db = connect();
    const version = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
    if ((version?.user_version ?? 0) > SCHEMA) return broken('newer');
    const { shop, orphans, bad } = takeStock(db).found;
    if (bad > 0)
      return broken('records', bad, shop.suppliers.length + shop.cores.length + orphans.length);
    const attic = db.getFirstSync('SELECT n FROM attic LIMIT 1') !== null;
    show({ ...START, phase: 'ready', shop, attic, ...readNotes(db) });
  } catch {
    broken('storage');
  }
}

/** The rows to write and the ids to delete. Records that did not change are the same objects as before. */
function difference<T extends { readonly id: string }>(before: readonly T[], after: readonly T[]) {
  const old = new Map(before.map((record) => [record.id, record]));
  const kept = new Set(after.map((record) => record.id));
  return {
    write: after.filter((record) => old.get(record.id) !== record),
    drop: before.filter((record) => !kept.has(record.id)).map((record) => record.id),
  };
}

const writeRow = (db: SQLiteDatabase, table: Table, record: { readonly id: string }): void => {
  db.runSync(
    `INSERT OR REPLACE INTO ${table} (id, body) VALUES (?, ?)`,
    record.id,
    JSON.stringify(record),
  );
};

function writeShop(db: SQLiteDatabase, after: Shop): void {
  for (const table of TABLE_NAMES) {
    const { write, drop } = difference<{ readonly id: string }>(
      board.shop[TABLES[table]],
      after[TABLES[table]],
    );
    for (const id of drop) db.runSync(`DELETE FROM ${table} WHERE id = ?`, id);
    for (const record of write) writeRow(db, table, record);
  }
}
/** Nothing is written that could not be read back at the next start. */
const isSound = (before: Shop, after: Shop): boolean =>
  difference(before.suppliers, after.suppliers).write.every((s) => readSupplier(s) !== null) &&
  difference(before.cores, after.cores).write.every((c) => readCore(c) !== null);

/** Writes first, shows afterwards. Anything but `saved` means that nothing has changed anywhere. */
export function commit(change: Change): Outcome {
  if (board.phase !== 'ready') return 'refused';
  if (change.shop !== undefined && !isSound(board.shop, change.shop)) return 'refused';
  if (!isDemo) {
    try {
      const db = connect();
      db.withTransactionSync(() => {
        if (change.shop !== undefined) writeShop(db, change.shop);
        for (const name of ['prefs', 'recall', 'copiedOn'] as const)
          if (change[name] !== undefined)
            db.runSync(
              'INSERT OR REPLACE INTO note (name, body) VALUES (?, ?)',
              name,
              JSON.stringify(change[name]),
            );
      });
    } catch {
      return 'full';
    }
  }
  show(change.prefs === undefined ? change : { ...change, prefsLost: false });
  return 'saved';
}

function putAway(which: 'unreadable' | 'everything'): boolean {
  if (board.phase !== 'broken' || board.trouble !== 'records') return false;
  try {
    const db = connect();
    const stock = takeStock(db);
    const rows =
      which === 'unreadable'
        ? stock.spoiled
        : TABLE_NAMES.flatMap((origin) => rowsOf(db, origin).map((row) => ({ ...row, origin })));
    db.withTransactionSync(() => {
      for (const { origin, id, body } of rows) {
        db.runSync('INSERT INTO attic (origin, id, body) VALUES (?, ?, ?)', origin, id, body);
        db.runSync(`DELETE FROM ${origin} WHERE id = ?`, id);
      }
      // Sound cores stay on the board under a stand-in for the supplier they lost.
      if (which === 'unreadable') {
        const known = new Set(stock.found.shop.suppliers.map((s) => s.id));
        for (const supplier of adopt(stock.found).suppliers)
          if (!known.has(supplier.id)) writeRow(db, 'supplier', supplier);
      }
    });
  } catch {
    return false;
  }
  open();
  return look().phase === 'ready';
}
/** Opens what can be read. The rest goes to the attic. */
export const openReadable = (): boolean => putAway('unreadable');
/** Begins with an empty board. Everything goes to the attic. */
export const startOver = (): boolean => putAway('everything');

/** Rows the app cannot read, word for word, for somebody to look at. Null when there are none. */
export function atticText(): string | null {
  try {
    const db = connect();
    const away = db.getAllSync<Row & { origin: string }>(
      'SELECT origin, id, body FROM attic ORDER BY n',
    );
    const here = board.trouble === 'records' ? takeStock(db).spoiled : [];
    const rows = [...away, ...here].map(({ origin, id, body }) => ({ origin, id, body }));
    return rows.length === 0
      ? null
      : JSON.stringify({ app: 'coreturn', unreadable: rows }, null, 1);
  } catch {
    return null;
  }
}
