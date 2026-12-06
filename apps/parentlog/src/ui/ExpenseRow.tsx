import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { EXPENSE_LABELS, formatDay, type ExpenseEntry, type Settings } from '../domain/index.ts';
import { money } from './format';
import { entryStatus } from './status';
import { space, tabular, useLogTheme } from './theme';

/** A leading symbol, the description and status on up to two lines, and the amount at the trailing edge. */
export function ExpenseRow({ entry, settings, onPress }: { entry: ExpenseEntry; settings: Settings; onPress: () => void }) {
  const { p } = useLogTheme();
  const status = entryStatus(entry);
  const title = entry.description || EXPENSE_LABELS[entry.category];
  const amount = money(entry.amountMinor, settings.currency);
  const day = formatDay(entry.occurredAt, entry.utcOffsetMin);
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={`${title}, ${amount}, ${day}, ${status?.label ?? ''}`} accessibilityHint="Opens the entry"
      onPress={onPress} style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : 'transparent' }]}
    >
      <Icon name="receipt" size={22} color={p.accent} />
      <View style={styles.text}>
        <Text numberOfLines={1} style={[styles.title, { color: entry.withdrawn ? p.muted : p.ink }, entry.withdrawn ? styles.struck : null]}>{title}</Text>
        <View style={styles.statusRow}>
          {status ? <Icon name={status.icon} size={15} color={p[status.color]} weight="semibold" /> : null}
          <Text style={[styles.sub, { color: status ? p[status.color] : p.muted }]}>{status?.label}</Text>
          <Text style={[styles.sub, tabular, { color: p.muted }]}>{day}</Text>
        </View>
      </View>
      <Text style={[styles.amount, tabular, { color: entry.withdrawn ? p.muted : p.ink }]}>{amount}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.s, borderBottomWidth: StyleSheet.hairlineWidth },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 17 },
  struck: { textDecorationLine: 'line-through' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  sub: { fontSize: 14 },
  amount: { fontSize: 17, fontWeight: '500' },
});
