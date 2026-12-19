import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { summaryWords, type HandoverSummary } from '../../domain/index.ts';
import type { LogPalette } from '../palette';
import { MIN_TARGET, RADIUS, space, tabular, useLogTheme } from '../theme';

type Status = 'onTime' | 'late' | 'missed' | 'cancelled';

const STATUS_SYMBOL: Readonly<Record<Status, IconName>> = { onTime: 'done', late: 'soon', missed: 'overdue', cancelled: 'close' };
const STATUS_COLOR: Readonly<Record<Status, keyof LogPalette>> = { onTime: 'onTime', late: 'late', missed: 'missed', cancelled: 'revised' };
const STATUS_WORD: Readonly<Record<Status, string>> = { onTime: 'on time', late: 'late', missed: 'missed', cancelled: 'cancelled' };

/** One line of 30-day handover counts. Each count pairs its status symbol and colour with a word. Hidden when there are no handovers. */
export function SummaryLine({ summary, onPress }: { summary: HandoverSummary; onPress: () => void }) {
  const { p } = useLogTheme();
  if (summary.total === 0) return null;
  const counts: Record<Status, number> = { onTime: summary.onTime, late: summary.late, missed: summary.missed, cancelled: summary.cancelled };
  const statuses = (Object.keys(STATUS_SYMBOL) as Status[]).filter((s) => counts[s] > 0);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={summaryWords(summary)}
      accessibilityHint="Shows late and missed handovers"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? p.well : p.panel, borderColor: p.rule }]}
    >
      <Text style={[styles.period, { color: p.muted }]}>30 days</Text>
      {statuses.map((s) => (
        <View key={s} style={styles.item}>
          <Icon name={STATUS_SYMBOL[s]} size={16} color={p[STATUS_COLOR[s]]} weight="semibold" />
          <Text style={[styles.number, tabular, { color: p.ink }]}>{counts[s]}</Text>
          <Text style={[styles.word, { color: p.muted }]}>{STATUS_WORD[s]}</Text>
        </View>
      ))}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.m, rowGap: space.xs, borderWidth: 1, borderRadius: RADIUS.chip, paddingHorizontal: space.m, paddingVertical: space.s, marginBottom: space.l },
  period: { fontSize: 15 },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  number: { fontSize: 15, fontWeight: '500' },
  word: { fontSize: 15 },
});
