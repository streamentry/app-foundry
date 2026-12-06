import {
  DEFAULT_SETTINGS, makeBill, makeExpense, makeRecipient, makeSettings, makeTask,
  type AppealStep, type Bill, type BillEvent, type Expense, type PayMethod, type Recipient, type Settings, type Task,
} from '../domain/index.ts';
import type { Txn } from './db';

export interface SettingsRow { currency: string; setup_done: number }
export interface RecipientRow { id: string; name: string }
export interface BillRow {
  id: string; recipient_id: string | null; provider: string; service_date: string; received_date: string; billed_minor: number;
  asked_minor: number; due_date: string | null; state: string; st_billed: number | null; st_allowed: number | null;
  st_plan_paid: number | null; st_share: number | null; pay_date: string | null; pay_amount: number | null; pay_method: string | null;
  pay_note: string | null; outcome: string | null; appeal_by: string | null; void_on: string | null; void_reason: string | null;
}
export interface EventRow { id: string; bill_id: string; on_date: string; kind: string; text: string }
export interface StepRow { id: string; bill_id: string; title: string; done: number }
export interface ExpenseRow { id: string; recipient_id: string | null; date: string; category: string; amount_minor: number; paid_by: string; note: string }
export interface TaskRow { id: string; title: string; due_date: string; repeat: string; anchor_day: number; done: number; done_on: string | null }

export const toSettings = (r: SettingsRow | null): Settings => (r ? makeSettings({ currency: r.currency, setupDone: r.setup_done === 1 }) : DEFAULT_SETTINGS);
export const toRecipient = (r: RecipientRow): Recipient => makeRecipient({ id: r.id, name: r.name });

export function toBill(r: BillRow, events: readonly EventRow[], steps: readonly StepRow[]): Bill {
  const hasStatement = r.st_billed !== null && r.st_allowed !== null && r.st_plan_paid !== null && r.st_share !== null;
  return makeBill({
    id: r.id, recipientId: r.recipient_id, provider: r.provider, serviceDate: r.service_date, receivedDate: r.received_date,
    billedMinor: r.billed_minor, askedMinor: r.asked_minor, dueDate: r.due_date, state: r.state as Bill['state'],
    statement: hasStatement ? { billedMinor: r.st_billed ?? 0, allowedMinor: r.st_allowed ?? 0, planPaidMinor: r.st_plan_paid ?? 0, shareMinor: r.st_share ?? 0 } : null,
    payment: r.pay_date !== null ? { date: r.pay_date, amountMinor: r.pay_amount ?? 0, method: (r.pay_method ?? 'other') as PayMethod, note: r.pay_note ?? '' } : null,
    outcome: r.outcome as Bill['outcome'], appealBy: r.appeal_by,
    voided: r.void_on !== null ? { on: r.void_on, reason: r.void_reason ?? '' } : null,
    steps: steps.map((s): AppealStep => ({ id: s.id, title: s.title, done: s.done === 1 })),
    events: events.map((e): BillEvent => ({ id: e.id, on: e.on_date, kind: e.kind as BillEvent['kind'], text: e.text })),
  });
}

export const toExpense = (r: ExpenseRow): Expense => makeExpense({
  id: r.id, recipientId: r.recipient_id, date: r.date, category: r.category as Expense['category'], amountMinor: r.amount_minor, paidBy: r.paid_by, note: r.note,
});

export const toTask = (r: TaskRow): Task => makeTask({
  id: r.id, title: r.title, dueDate: r.due_date, repeat: r.repeat as Task['repeat'], anchorDay: r.anchor_day, done: r.done === 1, doneOn: r.done_on,
});

export async function writeSettings(txn: Txn, s: Settings): Promise<void> {
  await txn.runAsync(
    'INSERT INTO settings (id, currency, setup_done) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET currency=excluded.currency, setup_done=excluded.setup_done',
    [s.currency, s.setupDone ? 1 : 0],
  );
}

export async function insertBillChildren(txn: Txn, b: Bill): Promise<void> {
  let position = 0;
  for (const e of b.events) {
    await txn.runAsync('INSERT INTO bill_events (id, bill_id, position, on_date, kind, text) VALUES (?, ?, ?, ?, ?, ?)', [e.id, b.id, position, e.on, e.kind, e.text]);
    position += 1;
  }
  position = 0;
  for (const s of b.steps) {
    await txn.runAsync('INSERT INTO bill_steps (id, bill_id, position, title, done) VALUES (?, ?, ?, ?, ?)', [s.id, b.id, position, s.title, s.done ? 1 : 0]);
    position += 1;
  }
}

const COLUMNS = `recipient_id, provider, service_date, received_date, billed_minor, asked_minor, due_date, state, st_billed, st_allowed,
  st_plan_paid, st_share, pay_date, pay_amount, pay_method, pay_note, outcome, appeal_by, void_on, void_reason`;

function billValues(b: Bill): (string | number | null)[] {
  const s = b.statement;
  const p = b.payment;
  return [
    b.recipientId, b.provider, b.serviceDate, b.receivedDate, b.billedMinor, b.askedMinor, b.dueDate, b.state,
    s?.billedMinor ?? null, s?.allowedMinor ?? null, s?.planPaidMinor ?? null, s?.shareMinor ?? null,
    p?.date ?? null, p?.amountMinor ?? null, p?.method ?? null, p?.note ?? null, b.outcome, b.appealBy, b.voided?.on ?? null, b.voided?.reason ?? null,
  ];
}

export async function insertBill(txn: Txn, b: Bill): Promise<void> {
  await txn.runAsync(`INSERT INTO bills (id, ${COLUMNS}) VALUES (?, ${COLUMNS.split(',').map(() => '?').join(', ')})`, [b.id, ...billValues(b)]);
  await insertBillChildren(txn, b);
}

/** Rewrites a stored bill and its children. Children are deleted explicitly, never through cascades. */
export async function rewriteBill(txn: Txn, b: Bill): Promise<void> {
  const sets = COLUMNS.split(',').map((c) => `${c.trim()} = ?`).join(', ');
  await txn.runAsync(`UPDATE bills SET ${sets} WHERE id = ?`, [...billValues(b), b.id]);
  await txn.runAsync('DELETE FROM bill_events WHERE bill_id = ?', [b.id]);
  await txn.runAsync('DELETE FROM bill_steps WHERE bill_id = ?', [b.id]);
  await insertBillChildren(txn, b);
}

export async function insertExpense(txn: Txn, e: Expense): Promise<void> {
  await txn.runAsync(
    `INSERT INTO expenses (id, recipient_id, date, category, amount_minor, paid_by, note) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET recipient_id=excluded.recipient_id, date=excluded.date, category=excluded.category,
       amount_minor=excluded.amount_minor, paid_by=excluded.paid_by, note=excluded.note`,
    [e.id, e.recipientId, e.date, e.category, e.amountMinor, e.paidBy, e.note],
  );
}

export async function insertTask(txn: Txn, t: Task): Promise<void> {
  await txn.runAsync(
    `INSERT INTO tasks (id, title, due_date, repeat, anchor_day, done, done_on) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET title=excluded.title, due_date=excluded.due_date, repeat=excluded.repeat,
       anchor_day=excluded.anchor_day, done=excluded.done, done_on=excluded.done_on`,
    [t.id, t.title, t.dueDate, t.repeat, t.anchorDay, t.done ? 1 : 0, t.doneOn],
  );
}
