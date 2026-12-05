import { Pressable, StyleSheet, Text, View } from 'react-native';
import { lineFormula, sourceLabel, type EstimateTotals, type LineResult } from '../domain/estimate';
import { UNIT_NAMES, type Job } from '../domain/model';
import { formatCenti, formatMoney, formatPercent } from '../domain/units';
import { DoubleRule } from './components';
import { fonts, MIN_TARGET, space, tabular, usePitchTheme } from './theme';

/** One estimate line: quantity and its source on the leading side, amount on the trailing side. */
export function LineRow({ result, symbol, onPress }: { result: LineResult; symbol: string; onPress: () => void }) {
  const { p } = usePitchTheme();
  const { line } = result;
  const qty = `${formatCenti(result.qtyCenti)} ${UNIT_NAMES[line.unit]}`;
  const amount = result.unpriced ? 'No price' : formatMoney(result.amountCents, symbol);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${line.name}. ${qty}. ${sourceLabel(result)}. ${result.unpriced ? 'No price yet, counted as zero.' : `Amount ${amount}.`}`}
      accessibilityHint="Edit this line"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : p.panel }]}
    >
      <View style={styles.main}>
        <Text style={[styles.name, { color: p.ink }]}>{line.name}</Text>
        <Text style={[styles.meta, tabular, { color: p.muted }]}>{qty}</Text>
        <Text style={[styles.meta, tabular, { color: p.muted }]}>{`${sourceLabel(result)} · ${lineFormula(result, symbol)}`}</Text>
      </View>
      <Text style={[styles.amount, tabular, { color: result.unpriced ? p.warn : p.ink }]}>{amount}</Text>
    </Pressable>
  );
}

function Sum({ label, value, big = false }: { label: string; value: string; big?: boolean }) {
  const { p } = usePitchTheme();
  return (
    <View style={styles.sum} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[big ? styles.sumLabelBig : styles.sumLabel, { color: p.ink }]}>{label}</Text>
      <Text style={[big ? styles.sumBig : styles.sumValue, tabular, { color: big ? p.total : p.ink }]}>{value}</Text>
    </View>
  );
}

/** Subtotal, tax and total under a double rule, with the total at 32pt. */
export function EstimateSummary({ job, estimate, symbol }: { job: Job; estimate: EstimateTotals; symbol: string }) {
  const { p } = usePitchTheme();
  return (
    <View style={[styles.summary, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <DoubleRule />
      <Sum label="Subtotal" value={formatMoney(estimate.subtotalCents, symbol)} />
      <Sum label={`Tax (${formatPercent(job.taxBp)})`} value={formatMoney(estimate.taxCents, symbol)} />
      <Sum label="Total" value={formatMoney(estimate.totalCents, symbol)} big />
      <Text style={[styles.meta, { color: p.muted }]}>Half-up rounding to the cent on every line and on tax.</Text>
      {estimate.unpricedCount > 0 ? (
        <Text style={[styles.meta, { color: p.warn }]}>
          {`${estimate.unpricedCount} line${estimate.unpricedCount === 1 ? ' has' : 's have'} no price yet and count as zero.`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 20, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m, paddingHorizontal: space.m, borderBottomWidth: StyleSheet.hairlineWidth },
  main: { flex: 1 },
  name: { fontSize: 17, fontWeight: '600' },
  meta: { fontSize: 13, lineHeight: 19 },
  amount: { fontSize: 18, fontWeight: '700' },
  summary: { borderWidth: 1, borderRadius: 4, padding: space.m, gap: space.s, marginTop: space.l },
  sum: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.m, flexWrap: 'wrap' },
  sumLabel: { fontSize: 16 },
  sumLabelBig: { fontFamily: fonts.display, fontSize: 18, fontWeight: '700' },
  sumValue: { fontSize: 17, fontWeight: '600' },
  sumBig: { fontFamily: fonts.display, fontSize: 32, fontWeight: '700' },
});
