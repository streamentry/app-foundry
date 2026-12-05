import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { CalcResult, EquipmentSummary } from '../domain/calc';
import { KIND_LABELS } from '../domain/model';
import { displayTenths, spokenTenths, UNIT_LABEL, type TempUnit } from '../domain/units';
import { fonts, MIN_TARGET, RADIUS, space, statusColor, tabular, useCoilTheme } from './theme';

function figure(result: CalcResult | null): string {
  return result && result.shown !== null ? displayTenths(result.shown) : '—';
}

function spoken(prefix: string, result: CalcResult | null): string {
  if (!result || result.shown === null) return `${prefix} not recorded`;
  return `${prefix} ${spokenTenths(result.shown)}, ${result.word.toLowerCase()}`;
}

function Figure({ label, result }: { label: string; result: CalcResult | null }) {
  const { p } = useCoilTheme();
  const color = result ? statusColor(p, result.status) : p.muted;
  return (
    <View style={styles.figure}>
      <Text style={[styles.figureLabel, { color: p.muted }]}>{label}</Text>
      <Text style={[styles.figureValue, tabular, { color: p.ink }]}>{figure(result)}</Text>
      {result && result.shown !== null ? <Text style={[styles.figureWord, { color }]}>{result.word}</Text> : null}
    </View>
  );
}

/** Home-list row: unit label and details on the leading edge, last superheat and subcooling on the trailing edge. */
export function EquipmentRow({ summary, unit, onPress }: { summary: EquipmentSummary; unit: TempUnit; onPress: () => void }) {
  const { p } = useCoilTheme();
  const { equipment: e, lastVisit } = summary;
  const detail = [KIND_LABELS[e.kind], [e.make, e.model].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
  const last = lastVisit ? `Last visit ${lastVisit.visitedOn}` : 'No visits yet';
  const label = [
    `${e.name}${e.site ? `, ${e.site}` : ''}`, detail, last,
    lastVisit ? `${spoken('Superheat', summary.superheat)}. ${spoken('Subcooling', summary.subcooling)}` : '',
    `Temperatures in ${unit === 'F' ? 'degrees Fahrenheit' : 'degrees Celsius'}`,
  ].filter(Boolean).join('. ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Opens the unit and its visit history"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={styles.info}>
        <Text style={[styles.name, { color: p.ink }]} numberOfLines={2}>{e.name}</Text>
        {detail ? <Text style={[styles.detail, { color: p.muted }]} numberOfLines={1}>{detail}</Text> : null}
        <Text style={[styles.detail, tabular, { color: p.muted }]}>{last}</Text>
      </View>
      {lastVisit ? (
        <View style={styles.figures}>
          <Figure label={`SH ${UNIT_LABEL[unit]}`} result={summary.superheat} />
          <Figure label={`SC ${UNIT_LABEL[unit]}`} result={summary.subcooling} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 40, borderWidth: 1, borderRadius: RADIUS, padding: space.m, marginBottom: space.s, flexDirection: 'row', alignItems: 'center', gap: space.m },
  info: { flex: 1 },
  name: { fontFamily: fonts.body, fontSize: 18, fontWeight: '700' },
  detail: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: 2 },
  figures: { flexDirection: 'row', gap: space.m },
  figure: { alignItems: 'flex-end', minWidth: 64 },
  figureLabel: { fontFamily: fonts.body, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  figureValue: { fontFamily: fonts.figure, fontSize: 22, fontWeight: '700' },
  figureWord: { fontFamily: fonts.body, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
});
