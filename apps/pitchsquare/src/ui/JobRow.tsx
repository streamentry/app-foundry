import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatCenti, formatMoney } from '../domain/units';
import type { JobSummary } from '../domain/summary';
import { fonts, MIN_TARGET, RADIUS, space, tabular, usePitchTheme } from './theme';

/** Home row: client, address and date on the leading side; squares and the estimate total on the trailing side. */
export function JobRow({ summary, symbol, onPress }: { summary: JobSummary; symbol: string; onPress: () => void }) {
  const { p } = usePitchTheme();
  const { job, roof, estimate } = summary;
  const squares = roof.planeCount === 0 ? 'No planes yet' : `${formatCenti(roof.squaresWasteCenti)} squares with waste`;
  const total = estimate.lines.length === 0 ? 'No estimate yet' : formatMoney(estimate.totalCents, symbol);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${job.client}${job.address ? `, ${job.address}` : ''}. ${job.date}. ${squares}. ${total === 'No estimate yet' ? total : `Estimate total ${total}`}.`}
      accessibilityHint="Open this job"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderColor: p.rule, backgroundColor: pressed ? p.well : p.panel }]}
    >
      <View style={styles.main}>
        <Text style={[styles.client, { color: p.ink }]} numberOfLines={2}>{job.client}</Text>
        {job.address ? <Text style={[styles.meta, { color: p.muted }]} numberOfLines={2}>{job.address}</Text> : null}
        <Text style={[styles.meta, tabular, { color: p.muted }]}>{job.date}</Text>
      </View>
      <View style={styles.end}>
        <Text style={[styles.squares, tabular, { color: p.ink }]}>{roof.planeCount === 0 ? '—' : formatCenti(roof.squaresWasteCenti)}</Text>
        <Text style={[styles.meta, { color: p.muted }]}>{roof.planeCount === 0 ? 'no planes' : 'squares'}</Text>
        <Text style={[styles.total, tabular, { color: p.total }]}>{total}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 40, flexDirection: 'row', gap: space.m, padding: space.m, borderWidth: 1, borderRadius: RADIUS, marginBottom: space.s },
  main: { flex: 1, gap: 2 },
  end: { alignItems: 'flex-end', gap: 2, maxWidth: '45%' },
  client: { fontFamily: fonts.display, fontSize: 19, fontWeight: '700' },
  meta: { fontSize: 14, lineHeight: 20 },
  squares: { fontSize: 22, fontWeight: '700' },
  total: { fontSize: 16, fontWeight: '700' },
});
