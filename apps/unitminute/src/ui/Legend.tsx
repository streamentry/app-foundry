import { StyleSheet, Text, View } from 'react-native';
import type { UnitsResult } from '../domain/index.ts';
import { count } from './format';
import { space, tabular, tintAt, useUnitTheme } from './theme';

/** One labelled swatch per timed code, so a wedge's colour is never the only way to read it. */
export function Legend({ lines, tintOfCode }: { lines: UnitsResult['lines']; tintOfCode: (code: string) => number | null }) {
  const { p } = useUnitTheme();
  if (lines.length === 0) return null;
  return (
    <View style={styles.legend}>
      {lines.map((l) => {
        const tint = tintOfCode(l.code);
        return (
          <View key={l.code} accessible accessibilityLabel={`${l.code}, ${l.minutes} minutes`} style={styles.item}>
            <View style={[styles.swatch, { backgroundColor: tint === null ? p.muted : tintAt(p, tint) }]} />
            <Text style={[styles.text, tabular, { color: p.ink }]}>{`${l.code}  ${count(l.minutes)} min`}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m, justifyContent: 'center', marginTop: space.m },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 12, height: 12, borderRadius: 6 },
  text: { fontSize: 15, fontWeight: '600' },
});
