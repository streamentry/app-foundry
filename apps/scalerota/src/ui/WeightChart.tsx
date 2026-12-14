import { StyleSheet, Text, View } from 'react-native';
import { describeSeries, type WeightSeries } from '../domain/history';
import { formatGrams } from '../domain/roster';
import { fonts, useScaleTheme } from './theme';

const CHART_HEIGHT = 64;
const BAR_MIN = 12;
const BAR_RANGE = 52;

/** Bar heights from the series: 12–64 pt scaled to min..max, or a flat 40 pt when every weigh-in matches. */
function barHeight(grams: number, min: number, max: number): number {
  if (max === min) return 40;
  return BAR_MIN + ((grams - min) / (max - min)) * BAR_RANGE;
}

/** Plain-View bar chart of recent weigh-ins. The spoken summary replaces the bars for screen readers. */
export function WeightChart({ series }: { series: WeightSeries }) {
  const { p } = useScaleTheme();
  const last = series.points.length - 1;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Weight, ${describeSeries(series)}`}>
      <View importantForAccessibility="no-hide-descendants">
        <View style={[styles.bars, { borderBottomColor: p.rule }]}>
          {series.points.map((pt, i) => (
            <View
              key={`${pt.date}-${i}`}
              style={[
                styles.bar,
                {
                  height: barHeight(pt.grams, series.min, series.max),
                  backgroundColor: i === last ? p.accent : p.muted,
                  opacity: i === last ? 1 : 0.7,
                },
              ]}
            />
          ))}
        </View>
        <View style={styles.labels}>
          <Text style={[styles.label, { color: p.muted }]}>{`min ${formatGrams(series.min)}`}</Text>
          <Text style={[styles.label, { color: p.muted }]}>{`max ${formatGrams(series.max)}`}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bars: {
    height: CHART_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  bar: { flex: 1, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  labels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  label: { fontFamily: fonts.body, fontSize: 13, fontVariant: ['tabular-nums'] },
});
