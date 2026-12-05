import { StyleSheet, Text, View } from 'react-native';
import { formatClock } from '../domain/dates.ts';
import type { DayGroup } from '../domain/log.ts';
import { isOut, STATUS_WORDS, type Reading } from '../domain/readings.ts';
import type { TempScale } from '../domain/temperature.ts';
import { sayTemp, showTemp } from './numbers.ts';
import type { HoldUnit } from '../domain/units.ts';
import { StatusTag } from './components';
import { fonts, space, tabular, useHoldTheme } from './theme.ts';

function ReadingLine({ r, unit, scale, recheck }: { r: Reading; unit: HoldUnit | undefined; scale: TempScale; recheck: Reading | undefined }) {
  const { p } = useHoldTheme();
  const out = isOut(r.status);
  const name = unit?.name ?? 'Unit removed';
  const follow = !out ? '' : recheck
    ? ` Rechecked at ${formatClock(recheck.takenAt)}: ${sayTemp(recheck.tenths, scale)}, ${STATUS_WORDS[recheck.status]}.`
    : ' No recheck logged.';
  const label = `${formatClock(r.takenAt)}, ${name}, ${sayTemp(r.tenths, scale)}, ${STATUS_WORDS[r.status]}, by ${r.initials}.${out ? ` Action: ${r.action}.` : ''}${r.note ? ` Note: ${r.note}.` : ''}${follow}`;
  return (
    <View accessible accessibilityLabel={label} style={[styles.line, { borderTopColor: p.rule }]}>
      <View style={styles.head}>
        <Text style={[styles.time, tabular, { color: p.muted }]}>{formatClock(r.takenAt)}</Text>
        <Text style={[styles.unit, { color: p.ink }]} numberOfLines={2}>{name}</Text>
        <Text style={[styles.temp, tabular, { color: out ? p.out : p.ink }]}>{showTemp(r.tenths, scale)}</Text>
      </View>
      <View style={styles.sub}>
        <StatusTag status={out ? 'out' : 'ok'} word={STATUS_WORDS[r.status].toUpperCase()} />
        <Text style={[styles.meta, { color: p.muted }]}>{r.initials}</Text>
      </View>
      {out ? <Text style={[styles.detail, { color: p.ink }]}>Action: {r.action}{r.note ? `. ${r.note}` : ''}</Text> : r.note ? <Text style={[styles.detail, { color: p.ink }]}>{r.note}</Text> : null}
      {out ? (
        <Text style={[styles.detail, { color: recheck ? p.ok : p.due }]}>
          {recheck ? `Rechecked ${formatClock(recheck.takenAt)}: ${showTemp(recheck.tenths, scale)}, ${STATUS_WORDS[recheck.status]}` : 'No recheck logged'}
        </Text>
      ) : null}
    </View>
  );
}

/** One day of the log: its readings with actions and rechecks, and a count of checklist ticks. */
export function LogDay({ day, unitById, scale, rechecks }: {
  day: DayGroup; unitById: ReadonlyMap<string, HoldUnit>; scale: TempScale; rechecks: ReadonlyMap<string, Reading>;
}) {
  const { p } = useHoldTheme();
  const summary = `${day.readings.length} ${day.readings.length === 1 ? 'reading' : 'readings'}${day.outCount ? `, ${day.outCount} out of range` : ''}`;
  return (
    <View style={[styles.card, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <Text accessibilityRole="header" style={[styles.date, tabular, { color: p.ink }]}>{day.date}</Text>
      <Text style={[styles.meta, { color: day.outCount ? p.out : p.muted }]}>
        {summary}{day.ticks.length ? ` · ${day.ticks.length} ${day.ticks.length === 1 ? 'task' : 'tasks'} ticked` : ''}
      </Text>
      {day.readings.map((r) => <ReadingLine key={r.id} r={r} unit={unitById.get(r.unitId)} scale={scale} recheck={rechecks.get(r.id)} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 12, padding: space.m, marginBottom: space.m },
  date: { fontFamily: fonts.body, fontSize: 20, fontWeight: '800' },
  meta: { fontFamily: fonts.body, fontSize: 14, marginBottom: space.s },
  line: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: space.s, gap: 4 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  time: { fontFamily: fonts.body, fontSize: 15, width: 48 },
  unit: { flex: 1, fontFamily: fonts.body, fontSize: 16, fontWeight: '600' },
  temp: { fontFamily: fonts.figure, fontSize: 20, fontWeight: '700' },
  sub: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  detail: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
});
