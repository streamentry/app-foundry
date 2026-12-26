import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { visitCounts, visitStatus, type HistoryEntry } from '../domain/index.ts';
import { formatDate, formatMinutes, formatTime } from './format';
import { fonts, PANEL_RADIUS, space, tabular, useSweepTheme } from './theme';
import { StateChip } from './visuals';

/** One History line: a visit with counts, or a derived missed day. Missed days stay visible. */
export function HistoryRow({ entry, now }: { entry: HistoryEntry; now: number }) {
  const { p } = useSweepTheme();
  if (entry.kind === 'missed') {
    return (
      <View accessible accessibilityLabel={`Missed: ${formatDate(entry.date)}`} style={[styles.row, { backgroundColor: p.panel, borderColor: p.missed }]}>
        <View style={styles.body}>
          <Text style={[styles.date, { color: p.ink }]}>{formatDate(entry.date)}</Text>
          <StateChip state="missed" />
          <Text style={[styles.meta, { color: p.muted }]}>Expected, no visit recorded</Text>
        </View>
      </View>
    );
  }
  const v = entry.visit;
  const c = visitCounts(v);
  const status = visitStatus(v, now);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Visit on ${formatDate(v.date)}, ${status}`}
      onPress={() => router.push({ pathname: '/visit/[id]', params: { id: v.id } })}
      style={({ pressed }) => [styles.row, { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={styles.body}>
        <Text style={[styles.date, { color: p.ink }]}>{formatDate(v.date)}</Text>
        <StateChip state={status} />
        <Text style={[styles.meta, tabular, { color: p.muted }]}>
          {`${formatTime(v.startedAt)}${v.durationMinutes === null ? '' : `, ${formatMinutes(v.durationMinutes)}`}`}
        </Text>
        <Text style={[styles.meta, tabular, { color: p.ink }]}>{`${c.done} done, ${c.skipped} skipped, ${c.issues} ${c.issues === 1 ? 'issue' : 'issues'}`}</Text>
        {v.voidReason ? <Text style={[styles.meta, { color: p.void }]} numberOfLines={2}>{`Void: ${v.voidReason}`}</Text> : null}
      </View>
      <Icon name="chevronRight" size={18} color={p.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, padding: space.m, borderWidth: StyleSheet.hairlineWidth, borderRadius: PANEL_RADIUS, marginBottom: space.s },
  body: { flex: 1, gap: space.xs },
  date: { fontFamily: fonts.heading, fontSize: 17, fontWeight: '600' },
  meta: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
});
