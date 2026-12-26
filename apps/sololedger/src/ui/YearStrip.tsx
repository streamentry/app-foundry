import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DateKey, YearCell } from '../domain/index.ts';
import { money } from './format';
import { MIN_TARGET, mono, RADIUS, space, useLedgerTheme } from './theme';

const BAR_MIN = 2;
const BAR_MAX = 32;

/** The four quarters of a fiscal year side by side. Bar height shows the size of each profit; sign is also in the figure. */
export function YearStrip({ cells, selected, currency, onSelect }: {
  cells: readonly YearCell[]; selected: DateKey; currency: string; onSelect: (start: DateKey) => void;
}) {
  const { p } = useLedgerTheme();
  const biggest = Math.max(1, ...cells.map((c) => Math.abs(c.profitMinor)));
  return (
    <View style={styles.row}>
      {cells.map((c) => {
        const isSelected = c.start === selected;
        const figure = money(c.profitMinor, currency);
        const height = Math.max(BAR_MIN, Math.round((Math.abs(c.profitMinor) / biggest) * BAR_MAX));
        return (
          <Pressable
            key={c.start}
            accessibilityRole="button"
            accessibilityLabel={`${c.label}, profit ${figure}${isSelected ? ', selected' : ''}`}
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(c.start)}
            style={[styles.cell, { backgroundColor: p.panel, borderColor: isSelected ? p.accent : p.rule, borderWidth: isSelected ? 2 : 1 }]}
          >
            <Text style={[styles.label, { color: isSelected ? p.ink : p.muted }]}>{c.label}</Text>
            <View style={styles.barWell}>
              <View style={{ height, width: '50%', borderRadius: 2, backgroundColor: c.profitMinor >= 0 ? p.income : p.expense }} />
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[mono, styles.figure, { color: p.ink }]}>{figure}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.s, marginTop: space.m, marginBottom: space.l },
  cell: { flex: 1, minWidth: MIN_TARGET, minHeight: 72, borderRadius: RADIUS.chip, paddingVertical: space.s, paddingHorizontal: space.xs, alignItems: 'center', gap: space.xs },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  barWell: { height: BAR_MAX, alignSelf: 'stretch', justifyContent: 'flex-end', alignItems: 'center' },
  figure: { fontSize: 12, width: '100%', textAlign: 'center' },
});
