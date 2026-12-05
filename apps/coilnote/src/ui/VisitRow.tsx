import { Pressable, StyleSheet, Text, View } from 'react-native';
import { computeResults, resultFor, type CalcResult } from '../domain/calc';
import type { Visit } from '../domain/model';
import { displayTenths, spokenTenths, UNIT_LABEL, type TempUnit } from '../domain/units';
import { fonts, MIN_TARGET, RADIUS, space, statusColor, tabular, useCoilTheme } from './theme';

function Cell({ label, result }: { label: string; result: CalcResult }) {
  const { p } = useCoilTheme();
  return (
    <View style={styles.cell}>
      <Text style={[styles.cellLabel, { color: p.muted }]}>{label}</Text>
      <Text style={[styles.cellValue, tabular, { color: p.ink }]}>{result.shown === null ? '—' : displayTenths(result.shown)}</Text>
      {result.shown !== null ? <Text style={[styles.cellWord, { color: statusColor(p, result.status) }]}>{result.word}</Text> : null}
    </View>
  );
}

function spoken(label: string, r: CalcResult): string {
  return r.shown === null ? `${label} not recorded` : `${label} ${spokenTenths(r.shown)}, ${r.word.toLowerCase()}`;
}

/** One visit in an equipment history: date on the leading edge, superheat, subcooling and split on the trailing edge. */
export function VisitRow({ visit, unit, onPress }: { visit: Visit; unit: TempUnit; onPress: () => void }) {
  const { p } = useCoilTheme();
  const results = computeResults(visit.reading, visit.targets, unit);
  const sh = resultFor(results, 'superheat');
  const sc = resultFor(results, 'subcooling');
  const sp = resultFor(results, 'split');
  const label = `Visit on ${visit.visitedOn}. ${spoken('Superheat', sh)}. ${spoken('Subcooling', sc)}. ${spoken('Split', sp)}. Temperatures in ${UNIT_LABEL[unit]}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Opens the visit"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.85 : 1 }]}
    >
      <Text style={[styles.date, tabular, { color: p.ink }]}>{visit.visitedOn}</Text>
      <View style={styles.cells}>
        <Cell label="SH" result={sh} />
        <Cell label="SC" result={sc} />
        <Cell label="SPLIT" result={sp} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 24, borderWidth: 1, borderRadius: RADIUS, padding: space.m, marginBottom: space.s, gap: space.s },
  date: { fontFamily: fonts.figure, fontSize: 15, fontWeight: '700' },
  cells: { flexDirection: 'row', gap: space.l },
  cell: { flex: 1 },
  cellLabel: { fontFamily: fonts.body, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  cellValue: { fontFamily: fonts.figure, fontSize: 20, fontWeight: '700' },
  cellWord: { fontFamily: fonts.body, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
});
