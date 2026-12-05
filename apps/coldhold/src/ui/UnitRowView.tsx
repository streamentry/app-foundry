import { Pressable, StyleSheet, Text, View } from 'react-native';
import { bandScale, type UnitRow } from '../domain/board.ts';
import { formatClock } from '../domain/dates.ts';
import type { TempScale } from '../domain/temperature.ts';
import { showTemp } from './numbers.ts';
import { BandBar } from './BandBar';
import { StatusTag } from './components';
import { describeRow, limitsCaption } from './describe.ts';
import { fonts, ROW_HEIGHT, space, tabular, useHoldTheme } from './theme.ts';

/** A full-width unit row: name and last reading, the thermometer band, then status and limits in words. */
export function UnitRowView({ row, scale, onPress }: { row: UnitRow; scale: TempScale; onPress: () => void }) {
  const { p } = useHoldTheme();
  const { unit, last, status } = row;
  const band = bandScale(unit);
  const accent = unit.kind === 'cold' ? p.cold : p.hot;
  const limits = limitsCaption(row, scale);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={describeRow(row, scale)}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={[styles.kindBar, { backgroundColor: accent }]} />
      <View style={styles.body}>
        <View style={styles.top}>
          <Text style={[styles.name, { color: p.ink }]} numberOfLines={2}>{unit.name}</Text>
          <Text style={[styles.value, tabular, { color: status === 'out' ? p.out : p.ink }]}>
            {last ? showTemp(last.tenths, scale) : '—'}
          </Text>
        </View>
        {band ? <BandBar scale={band} tenths={last?.tenths ?? null} status={status} /> : null}
        <View style={styles.bottom}>
          <StatusTag status={status} />
          <Text style={[styles.caption, { color: p.muted }]} numberOfLines={2}>
            {last ? `${formatClock(last.takenAt)} · ${last.initials} · ` : ''}{limits}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: ROW_HEIGHT, flexDirection: 'row', borderWidth: 1, borderRadius: 12, overflow: 'hidden', marginBottom: space.s },
  kindBar: { width: 6 },
  body: { flex: 1, paddingHorizontal: space.m, paddingVertical: space.s + 2, gap: space.s },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m },
  name: { flex: 1, fontFamily: fonts.body, fontSize: 18, fontWeight: '700' },
  value: { fontFamily: fonts.figure, fontSize: 24, fontWeight: '700' },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexWrap: 'wrap' },
  caption: { flex: 1, minWidth: 120, fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
});
