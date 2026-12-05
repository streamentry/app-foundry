import { StyleSheet, Text, View } from 'react-native';
import { computeResults, resultFor, type Metric } from '../domain/calc';
import type { Visit } from '../domain/model';
import { displayTenths, UNIT_LABEL, type TempUnit } from '../domain/units';
import { fonts, RADIUS, space, useCoilTheme } from './theme';

/** The previous visit's figures, shown above a new check so the tech has a baseline to compare with. */
export function Baseline({ equipmentName, unit, visit }: { equipmentName: string; unit: TempUnit; visit: Visit }) {
  const { p } = useCoilTheme();
  const results = computeResults(visit.reading, visit.targets, unit);
  const part = (label: string, metric: Metric) => {
    const r = resultFor(results, metric);
    return `${label} ${r.shown === null ? '—' : displayTenths(r.shown)}`;
  };
  const line = `${part('SH', 'superheat')} · ${part('SC', 'subcooling')} · ${part('Split', 'split')} ${UNIT_LABEL[unit]}`;
  return (
    <View accessible accessibilityLabel={`Last visit to ${equipmentName} on ${visit.visitedOn}. ${line}`} style={[styles.box, { backgroundColor: p.well }]}>
      <Text style={[styles.label, { color: p.muted }]}>{`LAST VISIT ${visit.visitedOn}`}</Text>
      <Text style={[styles.value, { color: p.ink }]}>{line}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: RADIUS, padding: space.m, marginBottom: space.l },
  label: { fontFamily: fonts.body, fontSize: 12, fontWeight: '800', letterSpacing: 1.4 },
  value: { fontFamily: fonts.figure, fontSize: 15, marginTop: 2 },
});
