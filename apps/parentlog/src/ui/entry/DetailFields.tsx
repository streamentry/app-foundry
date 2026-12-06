import { StyleSheet, Text, View } from 'react-native';
import {
  EXPENSE_LABELS, INCIDENT_LABELS, formatDateTime, myShareMinor, otherShareMinor, formatPercent,
  type Entry, type Settings,
} from '../../domain/index.ts';
import { money } from '../format';
import { microLabel, space, useLogTheme } from '../theme';

interface Item { readonly label: string; readonly value: string }

function items(e: Entry, s: Settings): Item[] {
  const party = (p: 'me' | 'other'): string => (p === 'me' ? 'Me' : s.otherParentLabel);
  const kids: Item[] = e.children.length ? [{ label: 'Children', value: e.children.join(', ') }] : [];
  switch (e.kind) {
    case 'handover': return [
      { label: 'Scheduled', value: formatDateTime(e.scheduledAt, e.utcOffsetMin) },
      ...(e.actualAt ? [{ label: 'Actual time', value: formatDateTime(e.actualAt, e.utcOffsetMin) }] : []),
      ...(e.cancelledBy ? [{ label: 'Cancelled by', value: party(e.cancelledBy) }] : []),
      ...(e.place ? [{ label: 'Place', value: e.place }] : []),
      ...(e.graceMinutes > 0 ? [{ label: 'Grace when logged', value: `${e.graceMinutes} min` }] : []),
      ...kids,
    ];
    case 'incident': return [
      { label: 'When', value: formatDateTime(e.occurredAt, e.utcOffsetMin) }, { label: 'Category', value: INCIDENT_LABELS[e.category] },
      { label: 'What happened', value: e.text }, ...(e.followUp ? [{ label: 'Follow-up', value: e.followUp }] : []), ...kids,
    ];
    case 'expense': return [
      { label: 'Date', value: formatDateTime(e.occurredAt, e.utcOffsetMin) }, { label: 'Category', value: EXPENSE_LABELS[e.category] },
      ...(e.description ? [{ label: 'Description', value: e.description }] : []),
      { label: 'Paid by', value: party(e.paidBy) },
      { label: `Other parent share (${formatPercent(e.otherShareBps)}%)`, value: money(otherShareMinor(e.amountMinor, e.otherShareBps), s.currency) },
      { label: 'Your share', value: money(myShareMinor(e.amountMinor, e.otherShareBps), s.currency) }, ...kids,
    ];
    case 'note': return [{ label: 'When', value: formatDateTime(e.occurredAt, e.utcOffsetMin) }, { label: 'Note', value: e.text }, ...kids];
  }
}

/** Label over value, one pair per line. */
export function DetailFields({ entry, settings }: { entry: Entry; settings: Settings }) {
  const { p } = useLogTheme();
  return (
    <View>
      {items(entry, settings).map((item) => (
        <View key={item.label} accessible accessibilityLabel={`${item.label}: ${item.value}`} style={[styles.item, { borderBottomColor: p.rule }]}>
          <Text style={[microLabel, { color: p.muted }]}>{item.label}</Text>
          <Text style={[styles.value, { color: p.ink }]}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { paddingVertical: space.s + 2, borderBottomWidth: StyleSheet.hairlineWidth, gap: 2 },
  value: { fontSize: 17, lineHeight: 23 },
});
