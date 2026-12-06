import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { STATION_LABELS, type Station, type StationCounts } from '../domain/index.ts';
import { hapticSelection } from './haptics';
import { plural } from './format';
import { MIN_TARGET, RADIUS, space, STATION_ICON, tabular, useLedgerTheme } from './theme';

const BIG_TEXT = 1.5;

interface StripProps {
  readonly counts: StationCounts;
  readonly selected: Station;
  readonly onSelect: (station: Station) => void;
}

/**
 * The home strip: one tappable cell per station with its count, on a dot track. At the largest text sizes it becomes
 * a vertical labelled list so nothing truncates. The filled dot marks the selected station; the word is always shown.
 */
export function StageStrip({ counts, selected, onSelect }: StripProps) {
  const { fontScale } = useWindowDimensions();
  const vertical = fontScale >= BIG_TEXT;
  const { p } = useLedgerTheme();
  const stations = [0, 1, 2, 3] as const;
  return (
    <View accessibilityRole="tablist" style={[styles.strip, { backgroundColor: p.panel, borderColor: p.rule }]}>
      {!vertical ? (
        <View style={styles.track} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <View style={[styles.rule, { backgroundColor: p.rule }]} />
          {stations.map((s) => (
            <View key={s} style={styles.dotCell}>
              <View style={[styles.dot, s === selected ? styles.dotOn : null, { borderColor: s === selected ? p.accent : p.muted, backgroundColor: s === selected ? p.accent : p.panel }]} />
            </View>
          ))}
        </View>
      ) : null}
      <View style={vertical ? styles.column : styles.row}>
        {stations.map((s) => {
          const on = s === selected;
          return (
            <Pressable
              key={s}
              accessibilityRole="tab"
              accessibilityLabel={`${STATION_LABELS[s]}, ${plural(counts[s], 'bill', 'bills')}`}
              accessibilityState={{ selected: on }}
              onPress={() => { if (!on) hapticSelection(); onSelect(s); }}
              style={({ pressed }) => [vertical ? styles.cellWide : styles.cell, { backgroundColor: on ? p.well : pressed ? p.well : 'transparent' }]}
            >
              <Icon name={STATION_ICON[s]} size={vertical ? 22 : 18} color={on ? p.accent : p.muted} />
              <Text style={[tabular, styles.count, { color: p.ink }]}>{counts[s]}</Text>
              <Text style={[styles.label, { color: on ? p.ink : p.muted, fontWeight: on ? '700' : '600' }]} numberOfLines={vertical ? 1 : 2}>{STATION_LABELS[s]}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.s, marginBottom: space.l },
  track: { height: 16, flexDirection: 'row', alignItems: 'center', marginTop: space.s },
  rule: { position: 'absolute', height: 2, start: '12.5%', end: '12.5%' },
  dotCell: { flex: 1, alignItems: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  dotOn: { width: 16, height: 16, borderRadius: 8 },
  row: { flexDirection: 'row' },
  column: { gap: space.xs },
  cell: { flex: 1, minHeight: MIN_TARGET + 20, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: RADIUS.chip, paddingVertical: space.s },
  cellWide: { minHeight: MIN_TARGET + 8, flexDirection: 'row', alignItems: 'center', gap: space.m, borderRadius: RADIUS.chip, paddingHorizontal: space.m },
  count: { fontSize: 22, fontWeight: '700' },
  label: { fontSize: 13, textAlign: 'center' },
});
