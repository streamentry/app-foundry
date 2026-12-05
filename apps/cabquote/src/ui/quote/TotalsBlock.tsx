import { StyleSheet, Text, View } from 'react-native';
import { localizeNumberText, taxFormula, type Totals } from '../../domain/index.ts';
import { Button } from '../components';
import { useApp } from '../../state/AppState';
import { money } from '../format';
import { space, tabular, useCabTheme } from '../theme';

function TotalLine({ label, value, note, strong = false }: { label: string; value: string; note?: string; strong?: boolean }) {
  const { p } = useCabTheme();
  return (
    <View accessible accessibilityLabel={`${label} ${value}${note ? `, ${note}` : ''}`} style={[styles.row, { borderBottomColor: p.rule }]}>
      <View style={styles.left}>
        <Text style={[styles.label, { color: p.ink, fontWeight: strong ? '700' : '400' }]}>{label}</Text>
        {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
      </View>
      <Text style={[styles.value, tabular, { color: p.ink }]}>{value}</Text>
    </View>
  );
}

/** Subtotal, discount and the optional tax with its working shown. The total itself lives in the pinned bar. */
export function TotalsBlock({ totals, taxBps, currency, onEdit }: { totals: Totals; taxBps: number; currency: string; onEdit?: () => void }) {
  const { sep } = useApp();
  return (
    <View>
      <TotalLine label="Subtotal" value={money(totals.subtotalMinor, currency)} />
      {totals.discountMinor > 0 ? <TotalLine label="Discount" value={`-${money(totals.discountMinor, currency)}`} /> : null}
      {taxBps > 0 ? <TotalLine label="Tax" value={money(totals.taxMinor, currency)} note={`${localizeNumberText(taxFormula(totals, taxBps), sep)} (rate entered by you)`} /> : null}
      {onEdit ? <Button kind="quiet" icon="edit" label="Discount, tax" accessibilityLabel="Edit discount, tax, address and notes" onPress={onEdit} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: space.s },
  left: { flex: 1 },
  label: { fontSize: 16 },
  note: { fontSize: 13, lineHeight: 18 },
  value: { fontSize: 17, fontWeight: '600' },
});
