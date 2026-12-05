import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { RULE_SOURCE, type UnitsResult } from '../domain/index.ts';
import { Body, SectionLabel } from './components';
import { count, plural } from './format';
import { microLabel, mono, RADIUS, space, tabular, tintAt, useUnitTheme } from './theme';

/** The unit total, each timed code's line, and the working as lines of arithmetic with the rule's source. */
export function UnitsPanel({ units, tintOfCode }: { units: UnitsResult; tintOfCode: (code: string) => number | null }) {
  const { p } = useUnitTheme();
  return (
    <View>
      <View accessible accessibilityLabel={`${units.totalUnits} units from ${units.timedMinutes} timed minutes`} style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <Icon name="timer" size={30} color={p.accent} />
        <View style={styles.heroText}>
          <Text style={[microLabel, { color: p.muted }]}>Units</Text>
          <Text style={[styles.big, tabular, { color: units.resolved ? p.ink : p.belowThreshold }]}>{units.resolved ? count(units.totalUnits) : '?'}</Text>
        </View>
        <Text style={[styles.minutes, tabular, { color: p.muted }]}>{`${count(units.timedMinutes)} min timed`}</Text>
      </View>
      {units.lines.map((l) => {
        const tint = tintOfCode(l.code);
        return (
          <View key={l.code} accessible accessibilityLabel={`${l.code}, ${l.minutes} minutes, ${units.resolved ? plural(l.units, 'unit', 'units') : 'tie'}`} style={[styles.line, { borderBottomColor: p.rule }]}>
            <View style={[styles.swatch, { backgroundColor: tint === null ? p.muted : tintAt(p, tint) }]} />
            <Text style={[styles.code, { color: p.ink }]}>{l.code}</Text>
            <Text style={[styles.cell, tabular, { color: p.muted }]}>{`${count(l.minutes)} min`}</Text>
            <Text style={[styles.cell, tabular, { color: p.ink }]}>{units.resolved ? plural(l.units, 'unit', 'units') : 'Tie'}</Text>
          </View>
        );
      })}
      {units.untimed.map((c) => (
        <View key={c} accessible accessibilityLabel={`${c}, untimed, 1 unit`} style={[styles.line, { borderBottomColor: p.rule }]}>
          <Icon name="done" size={14} color={p.counted} />
          <Text style={[styles.code, { color: p.ink }]}>{c}</Text>
          <Text style={[styles.cell, { color: p.muted }]}>Untimed</Text>
          <Text style={[styles.cell, tabular, { color: p.ink }]}>1 unit</Text>
        </View>
      ))}
      <SectionLabel icon="list">Working</SectionLabel>
      <View style={[styles.working, { backgroundColor: p.well }]}>
        {units.steps.map((s) => <Text key={s} style={[styles.step, mono, { color: p.ink }]}>{s}</Text>)}
      </View>
      <Body muted>{RULE_SOURCE}</Body>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.m },
  heroText: { flex: 1 },
  big: { fontSize: 44, lineHeight: 50, fontWeight: '600' },
  minutes: { fontSize: 15, fontWeight: '600', textAlign: 'auto' },
  line: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.s, borderBottomWidth: StyleSheet.hairlineWidth },
  swatch: { width: 12, height: 12, borderRadius: 6 },
  code: { flex: 1, fontSize: 16, fontWeight: '700' },
  cell: { fontSize: 15, minWidth: 64, textAlign: 'auto' },
  working: { borderRadius: RADIUS.chip, padding: space.m, gap: 6, marginBottom: space.s },
  step: { fontSize: 14, lineHeight: 20 },
});
