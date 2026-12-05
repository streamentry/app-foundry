import { mismatchMinor } from './bill.ts';
import { plainMinor } from './money.ts';
import { CATEGORY_LABELS, OUTCOME_LABELS, REPEAT_LABELS, STATE_LABELS, type Bill, type Expense, type Recipient, type Task } from './types.ts';

/** CSV cell with spreadsheet formula-injection protection: = + - @ tab and CR get a leading apostrophe. */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

const NUMERIC_COLUMNS: ReadonlySet<string> = new Set(['Billed', 'Bill asks for', 'Plan allowed', 'Plan paid', 'Your share', 'Difference', 'Amount']);
const PLAIN_AMOUNT = /^-?\d+\.\d{2}$/;

/** Numeric columns that hold a formatted amount (so a negative stays a number); everything else gets the injection guard. */
export function csvCellFor(column: string, value: string): string {
  return NUMERIC_COLUMNS.has(column) && PLAIN_AMOUNT.test(value) ? value : csvCell(value);
}

export const CSV_HEADER = [
  'Type', 'Recipient', 'Date', 'Provider or title', 'State', 'Billed', 'Bill asks for', 'Plan allowed', 'Plan paid', 'Your share',
  'Difference', 'Due', 'Appeal by', 'Outcome', 'Category', 'Paid by', 'Amount', 'Repeat', 'Done', 'Note',
] as const;

type Column = (typeof CSV_HEADER)[number];

function makeRow(values: Partial<Record<Column, string>>): string[] {
  return CSV_HEADER.map((name) => values[name] ?? '');
}

function billRow(b: Bill, names: ReadonlyMap<string, string>): string[] {
  const diff = mismatchMinor(b.askedMinor, b.statement);
  const lastNote = [...b.events].reverse().find((e) => e.kind === 'note')?.text ?? b.voided?.reason ?? '';
  return makeRow({
    Type: 'Bill', Recipient: b.recipientId ? names.get(b.recipientId) ?? '' : '', Date: b.receivedDate, 'Provider or title': b.provider,
    State: STATE_LABELS[b.state], Billed: plainMinor(b.billedMinor), 'Bill asks for': plainMinor(b.askedMinor),
    'Plan allowed': b.statement ? plainMinor(b.statement.allowedMinor) : '', 'Plan paid': b.statement ? plainMinor(b.statement.planPaidMinor) : '',
    'Your share': b.statement ? plainMinor(b.statement.shareMinor) : '', Difference: diff === null ? '' : plainMinor(diff),
    Due: b.dueDate ?? '', 'Appeal by': b.appealBy ?? '', Outcome: b.outcome ? OUTCOME_LABELS[b.outcome] : '',
    Amount: b.payment ? plainMinor(b.payment.amountMinor) : '', Note: lastNote,
  });
}

function expenseRow(e: Expense, names: ReadonlyMap<string, string>): string[] {
  return makeRow({
    Type: 'Expense', Recipient: e.recipientId ? names.get(e.recipientId) ?? '' : '', Date: e.date, Category: CATEGORY_LABELS[e.category],
    'Paid by': e.paidBy, Amount: plainMinor(e.amountMinor), Note: e.note,
  });
}

function taskRow(t: Task): string[] {
  return makeRow({
    Type: 'Task', Date: t.dueDate, 'Provider or title': t.title, Repeat: REPEAT_LABELS[t.repeat], Done: t.done ? t.doneOn ?? 'yes' : 'no',
  });
}

export interface CsvData {
  readonly recipients: readonly Recipient[];
  readonly bills: readonly Bill[];
  readonly expenses: readonly Expense[];
  readonly tasks: readonly Task[];
}

/** One sheet: bills, then expenses, then tasks. Amounts are plain 0.00 text, never grouped. */
export function toCSV(d: CsvData): string {
  const names = new Map(d.recipients.map((r) => [r.id, r.name] as const));
  const bills = [...d.bills].sort((a, b) => a.receivedDate.localeCompare(b.receivedDate) || a.id.localeCompare(b.id));
  const expenses = [...d.expenses].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const tasks = [...d.tasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id));
  const rows = [[...CSV_HEADER], ...bills.map((b) => billRow(b, names)), ...expenses.map((e) => expenseRow(e, names)), ...tasks.map(taskRow)];
  return rows.map((r) => r.map((v, i) => csvCellFor(CSV_HEADER[i] ?? '', v)).join(',')).join('\r\n') + '\r\n';
}
