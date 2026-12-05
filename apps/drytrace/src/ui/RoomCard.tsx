import { Pressable, StyleSheet, Text, View } from 'react-native';
import { describePoint, sparkline, type PointSummary, type RoomSummary } from '../domain/drying';
import { formatTenths } from '../domain/model';
import { Sparkline } from './Spark';
import { StatusTag } from './components';
import { CARD_RADIUS, fonts, MIN_TARGET, ROW_HEIGHT, space, tabular, useDryTheme } from './theme';

/** Dense 48pt point row. At large text sizes the status and sparkline wrap under the text. */
export function PointRow({ summary, onPress }: { summary: PointSummary; onPress: () => void }) {
  const { p } = useDryTheme();
  const { point, latest } = summary;
  const goal = point.goalTenths === null ? 'no goal' : `goal ${formatTenths(point.goalTenths)}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={describePoint(summary)}
      accessibilityHint="Opens the reading history"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderTopColor: p.rule, backgroundColor: pressed ? p.well : 'transparent' }]}
    >
      <View style={styles.text} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={[styles.name, { color: p.ink }]} numberOfLines={2}>
          {point.location ? `${point.material} · ${point.location}` : point.material}
        </Text>
        <Text style={[styles.figure, tabular, { color: p.muted }]}>
          {latest ? `${formatTenths(latest.tenths)} ${point.mode}` : `No reading · ${point.mode}`} · {goal}
        </Text>
      </View>
      <View style={styles.trail} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <StatusTag status={summary.status} />
        <Sparkline spark={sparkline(summary.readings, point.goalTenths)} goalTenths={point.goalTenths} />
      </View>
    </Pressable>
  );
}

export function RoomCard({ summary, onOpenPoint, onEditRoom, onAddPoint }: {
  summary: RoomSummary; onOpenPoint: (pointId: string) => void; onEditRoom: () => void; onAddPoint: () => void;
}) {
  const { p } = useDryTheme();
  const { room, points } = summary;
  const atGoal = points.filter((s) => s.status === 'atGoal').length;
  return (
    <View style={[styles.card, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <View style={styles.header}>
        <View style={styles.text}>
          <Text accessibilityRole="header" style={[styles.room, { color: p.ink }]}>{room.name}</Text>
          <Text style={[styles.figure, tabular, { color: p.muted }]}>
            {points.length === 0 ? 'No points yet' : `${atGoal} of ${points.length} at goal`}
          </Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Edit room ${room.name}`} onPress={onEditRoom} style={styles.link}>
          <Text style={[styles.linkText, { color: p.accent }]}>Edit</Text>
        </Pressable>
      </View>
      {points.map((s) => <PointRow key={s.point.id} summary={s} onPress={() => onOpenPoint(s.point.id)} />)}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Add a moisture point to ${room.name}`}
        onPress={onAddPoint}
        style={[styles.add, { borderTopColor: p.rule }]}
      >
        <Text style={[styles.linkText, { color: p.accent }]}>{points.length === 0 ? 'Add a moisture point' : 'Add another point'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: CARD_RADIUS, borderWidth: 1, overflow: 'hidden', marginBottom: space.m },
  header: { flexDirection: 'row', alignItems: 'center', paddingStart: space.l, paddingEnd: space.s, paddingVertical: space.s, gap: space.s },
  room: { fontFamily: fonts.display, fontSize: 19, fontWeight: '700' },
  row: { minHeight: ROW_HEIGHT, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s, paddingHorizontal: space.l, paddingVertical: space.s, borderTopWidth: StyleSheet.hairlineWidth },
  text: { flex: 1, flexBasis: 150, flexGrow: 1 },
  name: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600' },
  figure: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  trail: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexWrap: 'wrap' },
  link: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, alignItems: 'center', justifyContent: 'center' },
  linkText: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600' },
  add: { minHeight: MIN_TARGET, alignItems: 'center', justifyContent: 'center', borderTopWidth: StyleSheet.hairlineWidth },
});
