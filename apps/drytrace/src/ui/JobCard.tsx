import { Pressable, StyleSheet, Text, View } from 'react-native';
import { describeDay, describeProgress, type JobSummary } from '../domain/drying';
import { CARD_RADIUS, fonts, space, tabular, useDryTheme } from './theme';

const MAX_DOTS = 24;

/** One dot per point: filled when at goal, hollow otherwise. Decorative; the progress sentence carries the facts. */
function PointDots({ summary }: { summary: JobSummary }) {
  const { p } = useDryTheme();
  const all = summary.rooms.flatMap((r) => r.points);
  if (all.length === 0) return null;
  return (
    <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {all.slice(0, MAX_DOTS).map((s) => (
        <View
          key={s.point.id}
          style={[styles.dot, { borderColor: p.dry, backgroundColor: s.status === 'atGoal' ? p.dry : 'transparent' }]}
        />
      ))}
    </View>
  );
}

export function JobCard({ summary, onPress }: { summary: JobSummary; onPress: () => void }) {
  const { p } = useDryTheme();
  const { job } = summary;
  const closed = job.closedOn !== null;
  const attention = !closed && summary.notReadToday > 0 ? `${summary.notReadToday} not read today` : null;
  const state = closed ? `Closed ${job.closedOn}${job.closedEarly ? ', early' : ''}` : null;
  const label = [
    job.name, job.address, describeProgress(summary), describeDay(summary), state ?? attention ?? '',
  ].filter(Boolean).join('. ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Opens the job"
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: p.panel, borderColor: pressed ? p.accent : p.rule }]}
    >
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={[styles.name, { color: p.ink }]} numberOfLines={2}>{job.name}</Text>
        {job.address ? <Text style={[styles.meta, { color: p.muted }]} numberOfLines={1}>{job.address}</Text> : null}
        <Text style={[styles.progress, tabular, { color: p.ink }]}>{describeProgress(summary)}</Text>
        <PointDots summary={summary} />
        <Text style={[styles.meta, tabular, { color: p.muted }]}>{describeDay(summary)}</Text>
        {attention ? <Text style={[styles.flag, { color: p.stale }]}>{attention}</Text> : null}
        {state ? <Text style={[styles.flag, { color: p.muted }]}>{state}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: CARD_RADIUS, borderWidth: 1, padding: space.l, marginBottom: space.m, minHeight: 48 },
  name: { fontFamily: fonts.display, fontSize: 20, fontWeight: '700' },
  meta: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, marginTop: 2 },
  progress: { fontFamily: fonts.display, fontSize: 17, fontWeight: '600', marginTop: space.s },
  flag: { fontFamily: fonts.display, fontSize: 14, fontWeight: '700', marginTop: space.xs },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginVertical: space.s },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5 },
});
