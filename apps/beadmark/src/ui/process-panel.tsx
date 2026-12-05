import { Pressable, StyleSheet, Text, View } from 'react-native';
import { describeContinuity, PROCESS_LABELS, STATUS_WORDS, type ProcessContinuity } from '../domain';
import { ContinuityBar } from './continuity-ui';
import { fonts, MIN_TARGET, space, statusColor, tabular, useBeadTheme } from './theme';

/** One qualified process with its continuity bar, dates and status in words. Tapping edits the qualification. */
export function ProcessPanel({ pc, onPress }: { pc: ProcessContinuity; onPress: () => void }) {
  const { p } = useBeadTheme();
  const c = statusColor(p, pc.status);
  const q = pc.qualification;
  const days = pc.daysLeft < 0 ? `${-pc.daysLeft} d past` : `${pc.daysLeft} d left`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${describeContinuity(pc)}${q.positions ? ` Positions ${q.positions}.` : ''}`}
      accessibilityHint="Edit this qualified process"
      onPress={onPress}
      style={({ pressed }) => [styles.panel, { backgroundColor: pressed ? p.well : p.panel, borderColor: p.rule, borderStartColor: c }]}
    >
      <View style={styles.top} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={[styles.process, { color: p.ink }]}>{PROCESS_LABELS[q.process].toUpperCase()}</Text>
        <Text style={[styles.status, { color: c }]}>{STATUS_WORDS[pc.status]} · {days}</Text>
      </View>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <ContinuityBar remaining={pc.remaining} color={c} />
        <Text style={[styles.line, tabular, { color: p.muted }]}>
          {pc.lastUseFrom === 'ticket' ? 'Last logged use' : 'Qualified on'} {pc.lastUse} · window ends {pc.lapseDate}
        </Text>
        {q.positions ? <Text style={[styles.line, { color: p.muted }]}>Positions {q.positions}</Text> : null}
        {q.note ? <Text style={[styles.line, { color: p.muted }]}>{q.note}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderStartWidth: 8, padding: space.l, marginBottom: space.m, minHeight: MIN_TARGET },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: space.s },
  process: { fontFamily: fonts.stamp, fontSize: 26, fontWeight: '900', letterSpacing: 1 },
  status: { fontFamily: fonts.stamp, fontSize: 16, fontWeight: '900', letterSpacing: 1.2 },
  line: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
});
