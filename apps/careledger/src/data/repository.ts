import {
  addNote, addStep, advance, applyStatement, editDetails, makeBill, makeExpense, makeRecipient, makeSettings, makeTask, newBill, newId,
  removeStep, renameStep, setAppealBy, toggleStep, completeTask, newTask, reopenTask,
  type AdvanceExtras, type Bill, type BillFields, type BillState, type Ctx, type Expense, type Recipient, type Settings, type Statement,
  type BackupData, type Task, type Repeat,
} from '../domain/index.ts';
import { getDB, type Txn } from './db';
import {
  insertBill, insertExpense, insertTask, rewriteBill, toBill, toExpense, toRecipient, toSettings, toTask, writeSettings,
  type BillRow, type EventRow, type ExpenseRow, type RecipientRow, type SettingsRow, type StepRow, type TaskRow,
} from './rows';

export type Records = BackupData;

interface Snapshot {
  readonly settingsRow: SettingsRow | null;
  readonly recipients: RecipientRow[];
  readonly bills: BillRow[];
  readonly events: EventRow[];
  readonly steps: StepRow[];
  readonly expenses: ExpenseRow[];
  readonly tasks: TaskRow[];
}

export async function loadAll(): Promise<Records> {
  const db = await getDB();
  // One read transaction so every table comes from the same snapshot.
  const snaps: Snapshot[] = [];
  await db.withExclusiveTransactionAsync(async (txn) => {
    snaps.push({
      settingsRow: await txn.getFirstAsync<SettingsRow>('SELECT currency, setup_done FROM settings WHERE id = 1'),
      recipients: await txn.getAllAsync<RecipientRow>('SELECT id, name FROM recipients ORDER BY position'),
      bills: await txn.getAllAsync<BillRow>('SELECT * FROM bills ORDER BY received_date, id'),
      events: await txn.getAllAsync<EventRow>('SELECT id, bill_id, on_date, kind, text FROM bill_events ORDER BY bill_id, position'),
      steps: await txn.getAllAsync<StepRow>('SELECT id, bill_id, title, done FROM bill_steps ORDER BY bill_id, position'),
      expenses: await txn.getAllAsync<ExpenseRow>('SELECT * FROM expenses ORDER BY date, id'),
      tasks: await txn.getAllAsync<TaskRow>('SELECT * FROM tasks ORDER BY due_date, id'),
    });
  });
  const snap = snaps[0];
  if (!snap) throw new RangeError('Your records could not be read');
  const { settingsRow, recipients, bills, events, steps, expenses, tasks } = snap;
  const eventsBy = groupBy(events);
  const stepsBy = groupBy(steps);
  return {
    settings: toSettings(settingsRow),
    recipients: recipients.map(toRecipient),
    bills: bills.map((b) => toBill(b, eventsBy.get(b.id) ?? [], stepsBy.get(b.id) ?? [])),
    expenses: expenses.map(toExpense),
    tasks: tasks.map(toTask),
  };
}

function groupBy<T extends { bill_id: string }>(rows: readonly T[]): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const r of rows) out.set(r.bill_id, [...(out.get(r.bill_id) ?? []), r]);
  return out;
}

const makeCtx = (today: string): Ctx => ({ on: today, id: () => newId('h') });

async function readBill(txn: Txn, id: string): Promise<Bill> {
  const row = await txn.getFirstAsync<BillRow>('SELECT * FROM bills WHERE id = ?', [id]);
  if (!row) throw new RangeError('That bill is no longer in your records');
  const events = await txn.getAllAsync<EventRow>('SELECT id, bill_id, on_date, kind, text FROM bill_events WHERE bill_id = ? ORDER BY position', [id]);
  const steps = await txn.getAllAsync<StepRow>('SELECT id, bill_id, title, done FROM bill_steps WHERE bill_id = ? ORDER BY position', [id]);
  return toBill(row, events, steps);
}

/**
 * Loads the stored bill inside the transaction, applies a pure domain change and writes the result back. State rules are
 * enforced against the stored row here, not only in the screens. Returns the normalised bill that was stored.
 */
async function mutateBill(id: string, change: (stored: Bill) => Bill): Promise<Bill> {
  const db = await getDB();
  let saved: Bill | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const next = makeBill(change(await readBill(txn, id)));
    await rewriteBill(txn, next);
    saved = next;
  });
  if (!saved) throw new RangeError('That bill could not be saved');
  return saved;
}

export async function saveSettings(settings: Settings): Promise<void> {
  const s = makeSettings(settings);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const count = await txn.getFirstAsync<{ n: number }>('SELECT (SELECT COUNT(*) FROM bills) + (SELECT COUNT(*) FROM expenses) AS n');
    const stored = await txn.getFirstAsync<SettingsRow>('SELECT currency, setup_done FROM settings WHERE id = 1');
    if ((count?.n ?? 0) > 0 && stored && stored.currency !== s.currency) {
      throw new RangeError('The currency cannot change once you have bills or expenses. Totals are never mixed across currencies.');
    }
    await writeSettings(txn, s);
  });
}

/** First run: currency and the optional first person are stored together, or not at all. */
export async function completeFirstRun(settings: Settings, recipient: Recipient | null): Promise<void> {
  const s = makeSettings(settings);
  const r = recipient ? makeRecipient(recipient) : null;
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await writeSettings(txn, s);
    if (r) await insertRecipient(txn, r);
  });
}

async function insertRecipient(txn: Txn, r: Recipient): Promise<void> {
  const max = await txn.getFirstAsync<{ p: number | null }>('SELECT MAX(position) AS p FROM recipients');
  await txn.runAsync(
    'INSERT INTO recipients (id, name, position) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET name=excluded.name',
    [r.id, r.name, (max?.p ?? -1) + 1],
  );
}

export async function saveRecipient(recipient: Recipient): Promise<void> {
  const r = makeRecipient(recipient);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await insertRecipient(txn, r);
  });
}

/** Callers must confirm first. A recipient with bills or expenses is kept so records never lose their person. */
export async function deleteRecipient(id: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const used = await txn.getFirstAsync<{ n: number }>('SELECT (SELECT COUNT(*) FROM bills WHERE recipient_id = ?) + (SELECT COUNT(*) FROM expenses WHERE recipient_id = ?) AS n', [id, id]);
    if ((used?.n ?? 0) > 0) throw new RangeError('This person has bills or expenses. Keep the name so those records stay readable.');
    await txn.runAsync('DELETE FROM recipients WHERE id = ?', [id]);
  });
}

/** The id comes from the form so a second tap cannot create a second bill. */
export async function createBill(id: string, fields: BillFields, today: string): Promise<string> {
  const bill = newBill({ id, ...fields }, makeCtx(today));
  const db = await getDB();
  await db.withExclusiveTransactionAsync((txn) => insertBill(txn, bill));
  return id;
}

export const saveBillDetails = (id: string, fields: BillFields, today: string): Promise<Bill> => mutateBill(id, (b) => editDetails(b, fields, makeCtx(today)));
export const saveStatement = (id: string, statement: Statement, today: string): Promise<Bill> => mutateBill(id, (b) => applyStatement(b, statement, makeCtx(today)));
export const advanceBill = (id: string, to: BillState, extras: AdvanceExtras, today: string): Promise<Bill> => mutateBill(id, (b) => advance(b, to, extras, makeCtx(today)));
export const saveAppealBy = (id: string, date: string | null, today: string): Promise<Bill> => mutateBill(id, (b) => setAppealBy(b, date, makeCtx(today)));
export const saveNote = (id: string, text: string, today: string): Promise<Bill> => mutateBill(id, (b) => addNote(b, text, makeCtx(today)));
export const addChecklistStep = (id: string, title: string): Promise<Bill> => mutateBill(id, (b) => addStep(b, title, newId('s')));
export const renameChecklistStep = (id: string, stepId: string, title: string): Promise<Bill> => mutateBill(id, (b) => renameStep(b, stepId, title));
export const toggleChecklistStep = (id: string, stepId: string): Promise<Bill> => mutateBill(id, (b) => toggleStep(b, stepId));
export const removeChecklistStep = (id: string, stepId: string): Promise<Bill> => mutateBill(id, (b) => removeStep(b, stepId));

export async function saveExpense(expense: Expense): Promise<void> {
  const e = makeExpense(expense);
  const db = await getDB();
  await db.withExclusiveTransactionAsync((txn) => insertExpense(txn, e));
}

/** Callers must confirm first. */
export async function deleteExpense(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM expenses WHERE id = ?', [id]);
}

export interface TaskInput { readonly id?: string; readonly title: string; readonly dueDate: string; readonly repeat: Repeat }

/** Saves a task. Editing keeps its done state; a new task is open. Returns the stored task. */
export async function saveTask(input: TaskInput): Promise<Task> {
  const db = await getDB();
  let saved: Task | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = input.id ? await txn.getFirstAsync<TaskRow>('SELECT * FROM tasks WHERE id = ?', [input.id]) : null;
    const base = row ? toTask(row) : null;
    const fresh = newTask({ id: base?.id ?? newId('t'), title: input.title, dueDate: input.dueDate, repeat: input.repeat });
    const next = base ? makeTask({ ...fresh, done: base.done, doneOn: base.doneOn }) : fresh;
    await insertTask(txn, next);
    saved = next;
  });
  if (!saved) throw new RangeError('That task could not be saved');
  return saved;
}

/** Ticks a task off against the stored row. A repeating task creates its next occurrence in the same transaction. */
export async function toggleTask(id: string, today: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const row = await txn.getFirstAsync<TaskRow>('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!row) throw new RangeError('That task is no longer in your records');
    const stored = toTask(row);
    if (stored.done) {
      await insertTask(txn, reopenTask(stored));
      return;
    }
    const result = completeTask(stored, today, () => newId('t'));
    await insertTask(txn, result.done);
    if (result.next) await insertTask(txn, result.next);
  });
}

/** Callers must confirm first. */
export async function deleteTask(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM tasks WHERE id = ?', [id]);
}

export { deleteAllData, dumpRawRows, replaceAll, resetDatabase } from './maintenance';
