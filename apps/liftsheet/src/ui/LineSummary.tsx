import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatCurrency, KIND_LABELS, lineFormula, lineTotalMinor, type EstimateLine } from '../domain/index.ts';
import { DecisionTag } from './status';
import { fonts, MIN_TARGET, space, tabular, useLiftTheme } from './theme';

/** One estimate line: description, kind, the formula that produced the total, and the decision when there is one. */
export function LineSummary({ line, currency, onPress }: { line: EstimateLine; currency: string; onPress?: () => void }) {
  const { p } = useLiftTheme();
  const total = formatCurrency(lineTotalMinor(line), currency);
  const label = `${line.description}, ${KIND_LABELS[line.kind]}, ${total}, ${line.decision === 'pending' ? 'awaiting decision' : line.decision}`;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={label}
      accessibilityHint={onPress ? 'Edits this line' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderTopColor: p.rule, opacity: pressed ? 0.75 : 1 }]}
    >
      <View style={styles.flex}>
        <Text style={[styles.desc, { color: p.ink }]}>{line.description}</Text>
        <Text style={[styles.formula, tabular, { color: p.muted }]}>{`${KIND_LABELS[line.kind]}  ·  ${lineFormula(line, currency)}`}</Text>
        {line.decision !== 'pending' ? <View style={styles.tag}><DecisionTag decision={line.decision} /></View> : null}
      </View>
      <Text style={[styles.total, tabular, { color: line.decision === 'declined' ? p.declined : p.ink }]}>{total}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.m, minHeight: MIN_TARGET, paddingVertical: space.s, borderTopWidth: StyleSheet.hairlineWidth },
  desc: { fontFamily: fonts.heading, fontSize: 16, fontWeight: '700' },
  formula: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, marginTop: 2 },
  tag: { marginTop: space.xs },
  total: { fontFamily: fonts.heading, fontSize: 16, fontWeight: '800' },
});
