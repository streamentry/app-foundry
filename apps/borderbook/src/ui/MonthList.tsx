import { StyleSheet, Text, View } from 'react-native';
import type { MonthCount } from '../domain/index.ts';
import { monthName, plural } from './format';
import { MIN_TARGET, space, tabular, useBorderTheme } from './theme';

/** The large-text and screen-reader alternative to the year band: one row per month with days and places. */
export function MonthList({ months, year }: { months: readonly MonthCount[]; year: number }) {
  const { p } = useBorderTheme();
  return (
    <View>
      {months.map((m) => {
        const places = m.byPlace.map(([code, n]) => `${code} ${n}`).join(' · ');
        const name = monthName(m.month, year);
        return (
          <View
            key={m.month}
            accessible
            accessibilityLabel={m.days === 0 ? `${name}: no days away` : `${name}: ${plural(m.days, 'day', 'days')}. ${places}`}
            style={[styles.row, { borderBottomColor: p.rule }]}
          >
            <Text style={[styles.month, { color: p.ink }]}>{name}</Text>
            <View style={styles.detail}>
              <Text style={[tabular, styles.days, { color: m.days === 0 ? p.muted : p.ink }]}>{m.days === 0 ? 'None' : plural(m.days, 'day', 'days')}</Text>
              {m.days > 0 ? <Text style={[tabular, styles.places, { color: p.muted }]}>{places}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 6, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.s, borderBottomWidth: StyleSheet.hairlineWidth },
  month: { flex: 1, fontSize: 17, fontWeight: '600' },
  detail: { flex: 1.4, alignItems: 'flex-end' },
  days: { fontSize: 16, fontWeight: '700' },
  places: { fontSize: 14 },
});
