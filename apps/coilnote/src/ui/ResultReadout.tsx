import { StyleSheet, Text, View } from 'react-native';
import type { CalcResult } from '../domain/calc';
import { displayTenths, UNIT_LABEL, type TempUnit } from '../domain/units';
import { CrossFade, StatusTag } from './components';
import { fonts, RADIUS, space, statusColor, tabular, useCoilTheme } from './theme';

/**
 * One computed figure: a 40pt readout, the status word, then the formula and the substituted values underneath.
 * A result is never shown without its formula.
 */
export function ResultReadout({ result, unit }: { result: CalcResult; unit: TempUnit }) {
  const { p } = useCoilTheme();
  const value = result.shown === null ? '—' : displayTenths(result.shown);
  const color = statusColor(p, result.status);
  return (
    <View accessible accessibilityLabel={result.spoken} style={[styles.well, { backgroundColor: p.well }]}>
      <Text style={[styles.label, { color: p.muted }]}>{result.label.toUpperCase()}</Text>
      <CrossFade changeKey={`${result.shown ?? 'none'}-${result.status}-${unit}`}>
        <View style={styles.valueRow}>
          <Text style={[styles.value, tabular, { color: result.shown === null ? p.muted : p.ink }]} numberOfLines={1} adjustsFontSizeToFit>
            {value}
          </Text>
          {result.shown !== null ? <Text style={[styles.unit, { color: p.muted }]}>{UNIT_LABEL[unit]}</Text> : null}
        </View>
        {result.shown !== null ? <StatusTag status={result.status} /> : null}
        {result.needs ? <Text style={[styles.working, { color: p.muted }]}>{result.needs}</Text> : null}
        {result.targetText ? <Text style={[styles.target, { color }]}>{result.targetText}</Text> : null}
      </CrossFade>
      <Text style={[styles.formula, { color: p.muted }]}>{result.formula}</Text>
      {result.working ? <Text style={[styles.working, tabular, { color: p.ink }]}>{result.working}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  well: { borderRadius: RADIUS, padding: space.m, marginTop: space.s },
  label: { fontFamily: fonts.body, fontSize: 12, fontWeight: '800', letterSpacing: 1.4 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.s, marginVertical: space.xs },
  value: { fontFamily: fonts.figure, fontSize: 40, lineHeight: 48, fontWeight: '700' },
  unit: { fontFamily: fonts.body, fontSize: 18, fontWeight: '600' },
  target: { fontFamily: fonts.body, fontSize: 14, fontWeight: '600', marginTop: space.s },
  formula: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, marginTop: space.s },
  working: { fontFamily: fonts.figure, fontSize: 15, lineHeight: 22, marginTop: space.xs },
});
