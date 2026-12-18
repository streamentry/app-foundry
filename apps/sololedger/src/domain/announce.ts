import { spokenMoney } from './money.ts';
import { amountsOf } from './tax.ts';
import { KIND_LABELS, type Entry } from './types.ts';

export type SaveKind = 'new' | 'edit' | 'adjust';

/** The sentence read aloud by VoiceOver/TalkBack after an entry is saved. */
export function savedAnnouncement(entry: Entry, how: SaveKind, currency: string): string {
  const { grossMinor, taxMinor } = amountsOf(entry);
  const tax = taxMinor > 0 ? `, tax ${spokenMoney(taxMinor, currency)}` : '';
  const amount = spokenMoney(grossMinor, currency);
  switch (how) {
    case 'new': return `${KIND_LABELS[entry.kind]} saved, ${amount}${tax}.`;
    case 'edit': return `${KIND_LABELS[entry.kind]} updated, ${amount}${tax}.`;
    case 'adjust': return `Adjustment saved, ${amount}${tax}.`;
  }
}
