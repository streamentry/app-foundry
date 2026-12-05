import type { IconName } from '@foundry/icons';
import {
  EXPENSE_LABELS, INCIDENT_LABELS, REIMBURSEMENT_LABELS, formatTime, handoverLabel, otherShareMinor,
  type Entry, type EntryKind, type Reimbursement, type Settings,
} from '../domain/index.ts';
import { money } from './format';
import type { LogPalette } from './palette';

export interface Status {
  readonly icon: IconName;
  readonly label: string;
  readonly color: keyof LogPalette;
}

export const KIND_ICON: Readonly<Record<EntryKind, IconName>> = { handover: 'swap', incident: 'warning', expense: 'receipt', note: 'note' };

export const REIMBURSEMENT_ICON: Readonly<Record<Reimbursement, IconName>> = {
  OWED: 'coins', REQUESTED: 'bell', SETTLED: 'done', DISPUTED: 'warning', WAIVED: 'void',
};

const REIMBURSEMENT_COLOR: Readonly<Record<Reimbursement, keyof LogPalette>> = {
  OWED: 'accent', REQUESTED: 'accent', SETTLED: 'onTime', DISPUTED: 'late', WAIVED: 'revised',
};

/** The status of an entry as a symbol, a word and a colour role. Colour is never the only signal. Red is only for MISSED. */
export function entryStatus(e: Entry): Status | null {
  if (e.withdrawn) return { icon: 'void', label: 'Withdrawn', color: 'revised' };
  switch (e.kind) {
    case 'handover':
      switch (e.outcome) {
        case 'ON_TIME': return { icon: 'done', label: handoverLabel(e), color: 'onTime' };
        case 'LATE': return { icon: 'soon', label: handoverLabel(e), color: 'late' };
        case 'MISSED': return { icon: 'overdue', label: handoverLabel(e), color: 'missed' };
        case 'CANCELLED_AHEAD': return { icon: 'close', label: handoverLabel(e), color: 'revised' };
      }
      return null;
    case 'expense': return { icon: REIMBURSEMENT_ICON[e.reimbursement], label: REIMBURSEMENT_LABELS[e.reimbursement], color: REIMBURSEMENT_COLOR[e.reimbursement] };
    case 'incident': return null;
    case 'note': return null;
  }
}

export interface Description {
  readonly title: string;
  readonly sub: string;
}

const firstLine = (text: string): string => text.split('\n')[0] ?? '';

/** One line of title and one of detail for a timeline row. */
export function describeEntry(e: Entry, settings: Settings): Description {
  const kids = e.children.join(', ');
  switch (e.kind) {
    case 'handover': return { title: e.place ? `Handover, ${e.place}` : 'Handover', sub: kids };
    case 'incident': return { title: firstLine(e.text), sub: [INCIDENT_LABELS[e.category], kids].filter(Boolean).join(', ') };
    case 'expense': {
      const payer = e.paidBy === 'me' ? 'Me' : settings.otherParentLabel;
      return { title: `${money(e.amountMinor, settings.currency)} ${e.description || EXPENSE_LABELS[e.category]}`, sub: `Paid by ${payer}` };
    }
    case 'note': return { title: firstLine(e.text), sub: kids };
  }
}

export const timeText = (e: Entry): string => formatTime(e.occurredAt, e.utcOffsetMin);

export function expenseShareText(amountMinor: number, bps: number, currency: string): string {
  const other = otherShareMinor(amountMinor, bps);
  return `Other parent ${money(other, currency)}, you ${money(amountMinor - other, currency)}`;
}
