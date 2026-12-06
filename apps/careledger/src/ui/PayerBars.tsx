import { StyleSheet, Text, View } from 'react-native';
import type { PayerTotal } from '../domain/index.ts';
import { money } from './format';
import { space, tabular, useLedgerTheme } from './theme';

/** Per-payer totals as bars: the visual anchor of the expenses screen. Names and amounts are always written out. */
export function PayerBars({ payers, currency }: { payers: readonly PayerTotal[]; currency: string }) {
  const { p } = useLedgerTheme();
  const top = payers[0]?.totalMinor ?? 1;
  return (
    <View>
      {payers.map((payer) => {
        const name = payer.name || 'Not set';
        return (
          <View key={name} accessible accessibilityLabel={`${name}: ${money(payer.totalMinor, currency)}`} style={styles.row}>
            <View style={styles.head}>
              <Text style={[styles.name, { color: p.ink }]} numberOfLines={1}>{name}</Text>
              <Text style={[tabular, styles.amount, { color: p.ink }]}>{money(payer.totalMinor, currency)}</Text>
            </View>
            <View style={[styles.track, { backgroundColor: p.well }]}>
              <View style={[styles.fill, { backgroundColor: p.accent, width: `${Math.max(4, Math.round((payer.totalMinor / top) * 100))}%` }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { marginBottom: space.m },
  head: { flexDirection: 'row', justifyContent: 'space-between', gap: space.m },
  name: { flex: 1, fontSize: 16 },
  amount: { fontSize: 16, fontWeight: '600' },
  track: { height: 8, borderRadius: 4, marginTop: 6, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
});
