import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { formatCurrency, formatNumber, vehicleLabel, vehicleTag, STATUS_WORDS, type Summary } from '../domain/index.ts';
import { GradeBar, StateTag } from './status';
import { fonts, MIN_TARGET, space, tabular, useLiftTheme } from './theme';

function describe(s: Summary): string {
  const i = s.inspection;
  const awaiting = s.awaiting > 0 ? `, ${s.awaiting} awaiting decision` : '';
  return `${vehicleLabel(i)}, ${formatNumber(i.number)}, ${STATUS_WORDS[i.status].toLowerCase()}, ${s.counts.ok} OK, ${s.counts.watch} watch, ${s.counts.fix} fix${awaiting}`;
}

/** One open vehicle: name, tag, the three-segment grade bar and what is waiting on the customer. */
export function VehicleCard({ summary, onPress }: { summary: Summary; onPress: () => void }) {
  const { p } = useLiftTheme();
  const i = summary.inspection;
  const tag = vehicleTag(i);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={describe(summary)}
      accessibilityHint="Opens the inspection sheet"
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={styles.top}>
        <View style={[styles.tile, { backgroundColor: p.well }]}>
          <Icon name="travel" size={24} color={i.status === 'done' ? p.muted : p.accent} weight="semibold" />
        </View>
        <View style={styles.flex}>
          <Text numberOfLines={2} style={[styles.name, { color: p.ink }]}>{vehicleLabel(i)}</Text>
          <Text style={[styles.meta, tabular, { color: p.muted }]}>{[formatNumber(i.number), tag, i.customerName].filter(Boolean).join('  ·  ')}</Text>
        </View>
        <Icon name="chevronRight" size={18} color={p.muted} />
      </View>
      <GradeBar counts={summary.counts} />
      <View style={styles.bottom}>
        {summary.awaiting > 0 ? <StateTag word={`${summary.awaiting} AWAITING`} icon="soon" color={p.watch} /> : null}
        {i.status === 'done' ? <StateTag word="DONE" icon="done" color={p.declined} /> : null}
        {summary.totals.quoted.count > 0 ? (
          <Text style={[styles.total, tabular, { color: p.ink }]}>{formatCurrency(summary.totals.quoted.total, i.currency)}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderWidth: 1, borderRadius: 14, padding: space.l, marginBottom: space.m, gap: space.m, minHeight: MIN_TARGET * 2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  tile: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.heading, fontSize: 19, lineHeight: 24, fontWeight: '800' },
  meta: { fontFamily: fonts.body, fontSize: 14, marginTop: 2 },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexWrap: 'wrap' },
  total: { marginStart: 'auto', fontFamily: fonts.heading, fontSize: 17, fontWeight: '800' },
});
