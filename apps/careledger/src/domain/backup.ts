import { asRecord, list, readBill, readExpense, readRecipient, readSettings, readTask, str, type Rec } from './read.ts';
import type { Bill, Expense, Recipient, Settings, Task } from './types.ts';

export const BACKUP_FORMAT = 'careledger-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_CHARS = 10 * 1024 * 1024;
export const MAX_RECIPIENTS = 50;
export const MAX_BILLS = 10_000;
export const MAX_EXPENSES = 30_000;
export const MAX_TASKS = 10_000;

export interface BackupData {
  readonly settings: Settings;
  readonly recipients: readonly Recipient[];
  readonly bills: readonly Bill[];
  readonly expenses: readonly Expense[];
  readonly tasks: readonly Task[];
}

export interface Backup extends BackupData {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAt: string;
}

export function makeBackup(data: BackupData, now: Date): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...data };
}

function assertUnique(values: readonly string[], label: string): void {
  if (new Set(values).size !== values.length) throw new RangeError(`Backup has duplicate ${label}`);
}

/** Checks the whole collection: unique ids and every link pointing at a real recipient. Names the first bad record. */
export function assertIntegrity(data: BackupData): void {
  if (data.recipients.length > MAX_RECIPIENTS || data.bills.length > MAX_BILLS || data.expenses.length > MAX_EXPENSES || data.tasks.length > MAX_TASKS) {
    throw new RangeError('Backup has more records than CareLedger can hold');
  }
  assertUnique(data.recipients.map((r) => r.id), 'recipient ids');
  assertUnique(data.bills.map((b) => b.id), 'bill ids');
  assertUnique(data.expenses.map((e) => e.id), 'expense ids');
  assertUnique(data.tasks.map((t) => t.id), 'task ids');
  assertUnique(data.bills.flatMap((b) => [...b.events.map((e) => e.id), ...b.steps.map((s) => s.id)]), 'history or step ids');
  const people = new Set(data.recipients.map((r) => r.id));
  for (const b of data.bills) {
    if (b.recipientId !== null && !people.has(b.recipientId)) throw new RangeError(`Bill "${b.provider}" points at a missing recipient`);
  }
  for (const e of data.expenses) {
    if (e.recipientId !== null && !people.has(e.recipientId)) throw new RangeError(`An expense on ${e.date} points at a missing recipient`);
  }
}

function readEach<T>(items: unknown[], read: (v: unknown) => T, label: string): T[] {
  return items.map((item, index) => {
    try {
      return read(item);
    } catch (e: unknown) {
      throw new RangeError(`${label} ${index + 1}: ${e instanceof Error ? e.message : 'not valid'}`);
    }
  });
}

/** Parses and validates a backup file. Throws a RangeError naming the first invalid record; never partially accepts. */
export function parseBackup(text: string): Backup {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_CHARS) throw new RangeError('That file is too large to be a CareLedger backup.');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new RangeError('That file is not a CareLedger backup.');
  }
  const r: Rec = asRecord(raw, 'Backup');
  if (r['format'] !== BACKUP_FORMAT) throw new RangeError('That file is not a CareLedger backup.');
  if (r['version'] !== BACKUP_VERSION) throw new RangeError('That backup is from a different version of CareLedger.');
  const data: BackupData = {
    settings: readSettings(r['settings']),
    recipients: readEach(list(r, 'recipients'), readRecipient, 'Recipient'),
    bills: readEach(list(r, 'bills'), readBill, 'Bill'),
    expenses: readEach(list(r, 'expenses'), readExpense, 'Expense'),
    tasks: readEach(list(r, 'tasks'), readTask, 'Task'),
  };
  assertIntegrity(data);
  return makeBackup(data, new Date(str(r, 'exportedAt')));
}
