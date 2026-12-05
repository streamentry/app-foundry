import { Pressable, StyleSheet, Text, View } from 'react-native';
import { type LogEntry, type MaintItem } from '../domain';
import { MIN_TARGET, space, tabular, useTailTheme } from './theme';
import { displayTenths } from './numbers';

export const LOG_ROW_FONT = 14;

/** Logbook columns: date | tach | entry, divided by a fine grid. One accessible button that edits nothing; it opens the entry. */
export function LogRow({ entry, items, onPress }: { entry: LogEntry; items: readonly MaintItem[]; onPress: () => void }) {
  const { p } = useTailTheme();
  const names = entry.itemIds.map((id) => items.find((i) => i.id === id)?.name).filter((n): n is string => Boolean(n));
  const by = [entry.performedBy, entry.certNumber ? `cert ${entry.certNumber}` : ''].filter(Boolean).join(' · ');
  const spoken = [
    `${entry.date}, tach ${displayTenths(entry.tachTenths)} hours`, entry.description,
    names.length ? `Items satisfied: ${names.join(', ')}` : '', by ? `Signed off by ${by}` : '',
  ].filter(Boolean).join('. ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityHint="Opens this entry"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? p.well : p.panel, borderColor: p.rule }]}
    >
      <View style={[styles.cell, styles.date, { borderEndColor: p.rule }]}>
        <Text style={[styles.mono, tabular, { color: p.muted }]}>{entry.date}</Text>
      </View>
      <View style={[styles.cell, styles.tach, { borderEndColor: p.rule }]}>
        <Text style={[styles.mono, tabular, { color: p.ink }]}>{displayTenths(entry.tachTenths)}</Text>
      </View>
      <View style={[styles.cell, styles.entry]}>
        <Text style={[styles.desc, { color: p.ink }]}>{entry.description}</Text>
        {names.length ? <Text style={[styles.meta, { color: p.accent }]}>{names.join(' · ')}</Text> : null}
        {by ? <Text style={[styles.meta, { color: p.muted }]}>{by}</Text> : null}
      </View>
    </Pressable>
  );
}

/** Column captions that sit above the first row; hidden from screen readers because each row reads in full. */
export function LogHeader() {
  const { p } = useTailTheme();
  return (
    <View style={[styles.head, { backgroundColor: p.well, borderColor: p.rule }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Text style={[styles.caption, styles.colDate, { color: p.muted }]}>DATE</Text>
      <Text style={[styles.caption, styles.colTach, { color: p.muted }]}>TACH</Text>
      <Text style={[styles.caption, styles.entry, { color: p.muted }]}>ENTRY</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', borderWidth: 1, borderBottomWidth: 0, paddingVertical: space.s },
  caption: { fontSize: 12, fontWeight: '700', letterSpacing: 1.2, paddingHorizontal: space.s },
  row: { flexDirection: 'row', borderWidth: 1, borderTopWidth: 0, minHeight: MIN_TARGET + 12 },
  cell: { paddingVertical: space.m, paddingHorizontal: space.s },
  colDate: { width: 104 },
  colTach: { width: 84 },
  date: { width: 104, borderEndWidth: StyleSheet.hairlineWidth },
  tach: { width: 84, borderEndWidth: StyleSheet.hairlineWidth },
  entry: { flex: 1 },
  mono: { fontSize: LOG_ROW_FONT },
  desc: { fontSize: 16, lineHeight: 21, fontWeight: '600' },
  meta: { fontSize: 14, lineHeight: 19, marginTop: 2 },
});
