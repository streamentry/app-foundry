import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import type { DaySummary as Totals } from '../domain/index.ts';
import { count, plural } from './format';
import { microLabel, RADIUS, space, tabular, useUnitTheme } from './theme';

/** Today's totals across all its sessions, shown as one strip above the list of sessions. */
export function DaySummary({ summary }: { summary: Totals }) {
  const { p } = useUnitTheme();
  const waiting = summary.awaitingTie > 0;
  const figures = `${plural(summary.sessions, 'session', 'sessions')}, ${count(summary.timedMinutes)} timed minutes, ${plural(summary.units, 'unit', 'units')}`;
  const label = `Today: ${figures}` + (waiting ? `, ${summary.awaitingTie} waiting on a tie choice` : '');
  return (
    <View accessible accessibilityLabel={label} style={[styles.panel, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <View style={styles.header}>
        <Icon name="history" size={16} color={p.muted} />
        <Text style={[microLabel, { color: p.muted }]}>Today</Text>
      </View>
      <View style={styles.figures}>
        <Figure value={count(summary.sessions)} unit={summary.sessions === 1 ? 'session' : 'sessions'} color={p.ink} muted={p.muted} />
        <Figure value={count(summary.timedMinutes)} unit="min" color={p.ink} muted={p.muted} />
        <Figure value={count(summary.units)} unit={summary.units === 1 ? 'unit' : 'units'} color={p.accent} muted={p.muted} />
      </View>
      {waiting ? (
        <View style={styles.waiting}>
          <Icon name="warning" size={14} color={p.belowThreshold} />
          <Text style={[styles.waitingText, { color: p.belowThreshold }]}>{`${count(summary.awaitingTie)} waiting on a tie choice`}</Text>
        </View>
      ) : null}
    </View>
  );
}

function Figure({ value, unit, color, muted }: { value: string; unit: string; color: string; muted: string }) {
  return (
    <View style={styles.figure}>
      <Text style={[styles.value, tabular, { color }]}>{value}</Text>
      <Text style={[styles.unit, { color: muted }]}>{unit}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, gap: space.s, marginTop: space.l, marginBottom: space.m },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  figures: { flexDirection: 'row', gap: space.m },
  figure: { flex: 1 },
  value: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  unit: { fontSize: 13, fontWeight: '600' },
  waiting: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  waitingText: { fontSize: 14, fontWeight: '600' },
});
