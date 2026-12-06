import { StyleSheet, Text, View } from 'react-native';
import { taxFormula, type Amounts, type Entry } from '../domain/index.ts';
import { plainMoney } from './format';
import { microLabel, mono, RADIUS, space, useLedgerTheme } from './theme';

/** Net, tax and gross for the typed amount, with the working under them. */
export function EntryPreview({ amounts, entry, currency }: {
  amounts: Amounts; entry: Pick<Entry, 'amountMinor' | 'taxBps' | 'taxMode'>; currency: string;
}) {
  const { p } = useLedgerTheme();
  const rows: readonly (readonly [string, number])[] = [['Net', amounts.netMinor], ['Tax', amounts.taxMinor], ['Gross', amounts.grossMinor]];
  return (
    <View accessible accessibilityLabel={`Net ${plainMoney(amounts.netMinor, currency)}, tax ${plainMoney(amounts.taxMinor, currency)}, gross ${plainMoney(amounts.grossMinor, currency)}. ${taxFormula(entry)}`} style={[styles.box, { backgroundColor: p.panel, borderColor: p.rule }]}>
      {rows.map(([label, value]) => (
        <View key={label} style={styles.row}>
          <Text style={[microLabel, { color: p.muted }]}>{label}</Text>
          <Text style={[mono, styles.value, { color: p.ink }]}>{plainMoney(value, currency)}</Text>
        </View>
      ))}
      <Text style={[mono, styles.formula, { color: p.muted }]}>{taxFormula(entry)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: RADIUS.chip, padding: space.m, gap: 2, marginBottom: space.l },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  value: { fontSize: 15, fontWeight: '600' },
  formula: { fontSize: 12, marginTop: space.xs },
});
