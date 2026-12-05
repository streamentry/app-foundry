import type { DecimalSep } from './decimalInput.ts';
import { parseMoney, parsePercent } from './money.ts';
import {
  DEFAULT_OTHER_LABEL, MAX_GRACE_MINUTES, type ExpenseCategory, type ExpenseInput, type HandoverInput, type HandoverResult, type IncidentCategory,
  type IncidentInput, type NoteInput, type Party, type Settings,
} from './types.ts';
import { cleanChildren, cleanLine, makeSettings } from './validate.ts';

/** Turns what a form holds (text, dates, picks) into validated entry inputs. Empty required values give plain messages. */

export interface HandoverForm {
  readonly scheduledAt: Date;
  readonly actualAt: Date;
  readonly result: HandoverResult;
  readonly cancelledBy: Party | null;
  readonly place: string;
  readonly children: readonly string[];
}

export function parseHandoverForm(f: HandoverForm): HandoverInput {
  return {
    kind: 'handover', scheduledAt: f.scheduledAt, actualAt: f.result === 'happened' ? f.actualAt : null, result: f.result,
    cancelledBy: f.result === 'cancelled' ? f.cancelledBy : null, place: f.place, children: f.children,
  };
}

export interface IncidentForm {
  readonly occurredAt: Date;
  readonly category: IncidentCategory;
  readonly text: string;
  readonly followUp: string;
  readonly children: readonly string[];
}

export function parseIncidentForm(f: IncidentForm): IncidentInput {
  return { kind: 'incident', ...f };
}

export interface ExpenseForm {
  readonly occurredAt: Date;
  readonly category: ExpenseCategory;
  readonly description: string;
  readonly amountText: string;
  readonly paidBy: Party;
  readonly shareText: string;
  readonly children: readonly string[];
  readonly sep: DecimalSep;
}

export function parseExpenseForm(f: ExpenseForm): ExpenseInput {
  const amountMinor = parseMoney(f.amountText, f.sep);
  if (amountMinor === null) throw new RangeError('Enter the amount');
  const otherShareBps = parsePercent(f.shareText, f.sep);
  if (otherShareBps === null) throw new RangeError('Enter the other parent share in percent');
  return {
    kind: 'expense', occurredAt: f.occurredAt, category: f.category, description: f.description, amountMinor, paidBy: f.paidBy,
    otherShareBps, children: f.children,
  };
}

export function parseNoteForm(f: { occurredAt: Date; text: string; children: readonly string[] }): NoteInput {
  return { kind: 'note', ...f };
}

export interface SettingsForm {
  readonly setupDone: boolean;
  readonly otherParentLabel: string;
  readonly children: readonly string[];
  readonly graceMinutes: number;
  readonly shareText: string;
  readonly currency: string;
  readonly sep: DecimalSep;
}

export function parseSettingsForm(f: SettingsForm): Settings {
  return makeSettings({
    setupDone: f.setupDone,
    otherParentLabel: cleanLine(f.otherParentLabel, 'The label', 30) || DEFAULT_OTHER_LABEL,
    children: cleanChildren(f.children),
    graceMinutes: Math.min(MAX_GRACE_MINUTES, Math.max(0, f.graceMinutes)),
    otherShareBps: parsePercent(f.shareText, f.sep),
    currency: f.currency,
  });
}

/** Adds a child name to the list after cleaning and validating the whole list again. */
export function addChild(children: readonly string[], name: string): string[] {
  return cleanChildren([...children, name]);
}
