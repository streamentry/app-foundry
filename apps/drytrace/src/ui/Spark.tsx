import { StyleSheet, View } from 'react-native';
import type { Spark } from '../domain/drying';
import { useDryTheme } from './theme';

export const SPARK_WIDTH = 64;
export const SPARK_HEIGHT = 20;
const BAR = 4;
const GAP = 2;
const DASH = 5;
const DASH_GAP = 3;

/**
 * Drying curve for one point: bars for its latest readings falling toward a dashed goal line, built from Views.
 * Bars at or below the goal use the dry colour. Decorative: the row's label carries the same facts in words.
 */
export function Sparkline({ spark, goalTenths }: { spark: Spark; goalTenths: number | null }) {
  const { p } = useDryTheme();
  const goalBottom = spark.goal === null ? null : Math.round(spark.goal * (SPARK_HEIGHT - 2));
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.box, { backgroundColor: p.well }]}
    >
      <View style={styles.bars}>
        {spark.bars.map((fraction, i) => {
          const atGoal = spark.goal !== null && goalTenths !== null && fraction <= spark.goal;
          return (
            <View
              key={i}
              style={{ width: BAR, height: Math.max(2, Math.round(fraction * (SPARK_HEIGHT - 2))), borderRadius: 1, backgroundColor: atGoal ? p.dry : p.wet }}
            />
          );
        })}
      </View>
      {goalBottom !== null ? (
        <View style={[styles.goal, { bottom: goalBottom + 1 }]}>
          {Array.from({ length: Math.ceil(SPARK_WIDTH / (DASH + DASH_GAP)) }, (_, i) => (
            <View key={i} style={{ width: DASH, height: 1, marginEnd: DASH_GAP, backgroundColor: p.ink }} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: SPARK_WIDTH, height: SPARK_HEIGHT, borderRadius: 3, overflow: 'hidden', justifyContent: 'flex-end' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: GAP, paddingHorizontal: 3, paddingBottom: 1 },
  goal: { position: 'absolute', start: 0, end: 0, flexDirection: 'row' },
});
