import type { AppealStep, Bill, BillEvent, Expense, PaymentRecord, Recipient, Settings, Statement, Task, VoidRecord } from './types.ts';
import { makeBill, makeExpense, makePayment, makeRecipient, makeSettings, makeStatement, makeTask, makeVoid } from './validate.ts';

/** Strict readers for unknown JSON. Each returns a validated record or throws a RangeError. */

export type Rec = Record<string, unknown>;

export function asRecord(value: unknown, label: string): Rec {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Rec;
}
export function str(r: Rec, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}
export function nullableStr(r: Rec, key: string): string | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is not text`);
  return v;
}
export function num(r: Rec, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}
function bool(r: Rec, key: string): boolean {
  const v = r[key];
  if (typeof v !== 'boolean') throw new RangeError(`Backup field ${key} is not true or false`);
  return v;
}
export function list(r: Rec, key: string): unknown[] {
  const v = r[key];
  if (!Array.isArray(v)) throw new RangeError('Backup is incomplete');
  return v;
}

export function readSettings(v: unknown): Settings {
  const r = asRecord(v, 'Settings');
  return makeSettings({ currency: str(r, 'currency'), setupDone: bool(r, 'setupDone') });
}

export function readRecipient(v: unknown): Recipient {
  const r = asRecord(v, 'Recipient');
  return makeRecipient({ id: str(r, 'id'), name: str(r, 'name') });
}

function readStatement(v: unknown): Statement | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Statement');
  return makeStatement({ billedMinor: num(r, 'billedMinor'), allowedMinor: num(r, 'allowedMinor'), planPaidMinor: num(r, 'planPaidMinor'), shareMinor: num(r, 'shareMinor') });
}

function readPayment(v: unknown): PaymentRecord | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Payment record');
  return makePayment({ date: str(r, 'date'), amountMinor: num(r, 'amountMinor'), method: str(r, 'method') as PaymentRecord['method'], note: str(r, 'note') });
}

function readVoid(v: unknown): VoidRecord | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Void record');
  return makeVoid({ on: str(r, 'on'), reason: str(r, 'reason') });
}

function readEvent(v: unknown): BillEvent {
  const r = asRecord(v, 'History entry');
  return { id: str(r, 'id'), on: str(r, 'on'), kind: str(r, 'kind') as BillEvent['kind'], text: str(r, 'text') };
}

function readStep(v: unknown): AppealStep {
  const r = asRecord(v, 'Checklist step');
  return { id: str(r, 'id'), title: str(r, 'title'), done: bool(r, 'done') };
}

export function readBill(v: unknown): Bill {
  const r = asRecord(v, 'Bill');
  return makeBill({
    id: str(r, 'id'), recipientId: nullableStr(r, 'recipientId'), provider: str(r, 'provider'), serviceDate: str(r, 'serviceDate'),
    receivedDate: str(r, 'receivedDate'), billedMinor: num(r, 'billedMinor'), askedMinor: num(r, 'askedMinor'), dueDate: nullableStr(r, 'dueDate'),
    state: str(r, 'state') as Bill['state'], statement: readStatement(r['statement']), payment: readPayment(r['payment']),
    outcome: nullableStr(r, 'outcome') as Bill['outcome'], appealBy: nullableStr(r, 'appealBy'), voided: readVoid(r['voided']),
    steps: list(r, 'steps').map(readStep), events: list(r, 'events').map(readEvent),
  });
}

export function readExpense(v: unknown): Expense {
  const r = asRecord(v, 'Expense');
  return makeExpense({
    id: str(r, 'id'), recipientId: nullableStr(r, 'recipientId'), date: str(r, 'date'), category: str(r, 'category') as Expense['category'],
    amountMinor: num(r, 'amountMinor'), paidBy: str(r, 'paidBy'), note: str(r, 'note'),
  });
}

export function readTask(v: unknown): Task {
  const r = asRecord(v, 'Task');
  return makeTask({
    id: str(r, 'id'), title: str(r, 'title'), dueDate: str(r, 'dueDate'), repeat: str(r, 'repeat') as Task['repeat'],
    anchorDay: num(r, 'anchorDay'), done: bool(r, 'done'), doneOn: nullableStr(r, 'doneOn'),
  });
}
