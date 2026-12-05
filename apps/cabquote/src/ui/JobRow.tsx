import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatQuoteLabel, JOB_STATUS_LABELS, quoteTotals, type JobStatus, type Quote } from '../domain/index.ts';
import { money } from './format';
import { StatusChip } from './status';
import { space, tabular, useCabTheme } from './theme';

/** One job: customer and total on top, number and title below, status chip with symbol and word. At least 72pt tall. */
export function JobRow({ quote, customerName, status, currency, onPress }: {
  quote: Quote; customerName: string; status: JobStatus; currency: string; onPress: () => void;
}) {
  const { p } = useCabTheme();
  const total = money(quoteTotals(quote).totalMinor, currency);
  const label = formatQuoteLabel(quote.number);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${customerName}, ${quote.title || 'no title'}, ${total}, ${JOB_STATUS_LABELS[status]}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : 'transparent' }]}
    >
      <View style={styles.top}>
        <Text style={[styles.name, { color: p.ink }]} numberOfLines={1}>{customerName}</Text>
        <Text style={[styles.amount, tabular, { color: p.ink }]}>{total}</Text>
      </View>
      <View style={styles.bottom}>
        <Text style={[styles.sub, { color: p.muted }]} numberOfLines={1}>{quote.title ? `${label} · ${quote.title}` : label}</Text>
        <StatusChip status={status} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 72, paddingVertical: space.m, borderBottomWidth: StyleSheet.hairlineWidth, gap: space.xs, justifyContent: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.m },
  name: { flex: 1, fontSize: 17, fontWeight: '600' },
  amount: { fontSize: 17, fontWeight: '600' },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.m },
  sub: { flex: 1, fontSize: 14 },
});
