import { otherShareMinor } from './ledger.ts';
import { formatCurrency } from './money.ts';
import { handoverLabel } from './timeline.ts';
import type { Entry } from './types.ts';

/** The sentence read aloud after an entry is saved. `isNew` picks "saved" over "updated". */
export function savedAnnouncement(entry: Entry, isNew: boolean, currency: string): string {
  const verb = isNew ? 'saved' : 'updated';
  switch (entry.kind) {
    case 'handover': {
      const label = handoverLabel(entry);
      return `Handover ${verb}, ${label.charAt(0).toLowerCase()}${label.slice(1)}.`;
    }
    case 'expense': {
      const share = otherShareMinor(entry.amountMinor, entry.otherShareBps);
      return `Expense ${verb}, ${formatCurrency(entry.amountMinor, currency)}, their share ${formatCurrency(share, currency)}.`;
    }
    case 'incident': return `Incident ${verb}.`;
    case 'note': return `Note ${verb}.`;
  }
}
