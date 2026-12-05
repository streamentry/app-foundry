import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { money } from './format';
import { useReduceMotion } from './motion';
import { microLabel, space, tabular, useCabTheme } from './theme';
import { useCountedValue } from './useCountedValue';

/**
 * The pinned total: a large figure that always matches the line items, a one-line breakdown and the single
 * dominant action. It counts to its new value when a line changes and swaps instantly with reduced motion.
 * It sits inside Screen's panel footer, which draws the hard 1pt top rule. No shadow. It grows with text size.
 */
export function TotalBar({ totalMinor, currency, summary, label = 'Total', action }: {
  totalMinor: number; currency: string; summary?: string; label?: string; action?: ReactNode;
}) {
  const { p } = useCabTheme();
  const reduce = useReduceMotion();
  const shown = useCountedValue(totalMinor, reduce);
  return (
    <View>
      <View style={styles.row}>
        <Text style={[microLabel, styles.label, { color: p.muted }]}>{label}</Text>
        <Text
          accessible
          accessibilityRole="summary"
          accessibilityLabel={`${label} ${money(totalMinor, currency)}`}
          style={[styles.figure, tabular, { color: p.ink }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {money(shown, currency)}
        </Text>
      </View>
      {summary ? <Text style={[styles.summary, { color: p.muted }]}>{summary}</Text> : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.m },
  label: { flexShrink: 0 },
  figure: { flexShrink: 1, fontSize: 34, lineHeight: 42, fontWeight: '600', textAlign: 'auto' },
  summary: { fontSize: 14, lineHeight: 20, textAlign: 'auto', alignSelf: 'flex-end' },
});
