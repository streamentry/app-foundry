import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { canEditDetails, dateLabel, type Bill } from '../../domain/index.ts';
import { IconButton } from '../components';
import { money } from '../format';
import { StateChip } from '../status';
import { RADIUS, space, tabular, useLedgerTheme } from '../theme';

/** The bill as it arrived: the amount it asks for in 28pt figures, then the dates the family typed in. */
export function BillPanel({ bill, person, currency }: { bill: Bill; person: string; currency: string }) {
  const { p } = useLedgerTheme();
  const facts: readonly (readonly [string, string])[] = [
    ['Billed', money(bill.billedMinor, currency)], ['Service date', dateLabel(bill.serviceDate)], ['Arrived', dateLabel(bill.receivedDate)],
    ...(bill.dueDate ? [['Due', dateLabel(bill.dueDate)] as const] : []),
  ];
  return (
    <View style={[styles.panel, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <View style={styles.top}>
        <View style={styles.flex}>
          <Text style={[styles.cap, { color: p.muted }]}>Bill asks for</Text>
          <Text accessibilityLabel={`Bill asks for ${money(bill.askedMinor, currency)}`} style={[tabular, styles.amount, { color: p.ink }]}>{money(bill.askedMinor, currency)}</Text>
        </View>
        {canEditDetails(bill.state) ? <IconButton icon="edit" label="Edit bill details" onPress={() => router.push({ pathname: '/bill-form', params: { id: bill.id } })} /> : null}
      </View>
      <View style={styles.chips}>
        <StateChip state={bill.state} />
        {person ? <View style={styles.person}><Icon name="person" size={16} color={p.muted} /><Text style={[styles.facts, { color: p.muted }]}>{person}</Text></View> : null}
      </View>
      <View style={styles.grid}>
        {facts.map(([k, v]) => (
          <View key={k} accessible accessibilityLabel={`${k}: ${v}`} style={styles.fact}>
            <Text style={[styles.cap, { color: p.muted }]}>{k}</Text>
            <Text style={[tabular, styles.factValue, { color: p.ink }]}>{v}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, marginTop: space.l },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  flex: { flex: 1 },
  cap: { fontSize: 13, fontWeight: '600' },
  amount: { fontSize: 28, fontWeight: '700' },
  chips: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.m, marginTop: space.s },
  person: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  facts: { fontSize: 15 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.l, marginTop: space.l },
  fact: { minWidth: 120 },
  factValue: { fontSize: 16, fontWeight: '600' },
});
