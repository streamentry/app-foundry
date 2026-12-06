import {
  EXPENSE_LABELS, FIELD_LABELS, INCIDENT_LABELS, OUTCOME_LABELS, REIMBURSEMENT_LABELS, formatDateTime, parseMoney,
  type Entry, type ExpenseCategory, type HandoverOutcome, type IncidentCategory, type Reimbursement, type Settings,
} from '../domain/index.ts';
import { money } from './format';

const TIME_FIELDS = new Set(['scheduledAt', 'actualAt', 'occurredAt']);

function oneOf<T extends string>(labels: Readonly<Record<T, string>>, value: string): string {
  return (labels as Readonly<Record<string, string>>)[value] ?? value;
}

/** Turns the stored text of a tracked field into what the person would read. */
export function fieldValueText(field: string, value: string, entry: Entry, settings: Settings, offsetMin: number = entry.utcOffsetMin): string {
  if (value === '') return 'None';
  if (TIME_FIELDS.has(field)) return formatDateTime(value, offsetMin);
  switch (field) {
    case 'amount': return money(parseMoney(value) ?? 0, settings.currency);
    case 'otherShare': return `${value}%`;
    case 'paidBy':
    case 'cancelledBy': return value === 'me' ? 'Me' : settings.otherParentLabel;
    case 'outcome': return oneOf<HandoverOutcome>(OUTCOME_LABELS, value);
    case 'reimbursement': return oneOf<Reimbursement>(REIMBURSEMENT_LABELS, value);
    case 'category': return entry.kind === 'expense' ? oneOf<ExpenseCategory>(EXPENSE_LABELS, value) : oneOf<IncidentCategory>(INCIDENT_LABELS, value);
    default: return value;
  }
}

export const fieldLabel = (field: string): string => FIELD_LABELS[field] ?? field;
