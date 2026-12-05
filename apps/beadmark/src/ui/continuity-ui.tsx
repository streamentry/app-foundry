import { Pressable, StyleSheet, Text, View } from 'react-native';
import { chipText, describeContinuity, STATUS_WORDS, type ProcessContinuity, type WelderContinuity } from '../domain';
import { fonts, MIN_TARGET, space, statusColor, tabular, useBeadTheme } from './theme';

/** A 6pt bar showing how much of the window remains, with the status written beside it by the caller. */
export function ContinuityBar({ remaining, color }: { remaining: number; color: string }) {
  const { p } = useBeadTheme();
  return (
    <View style={[styles.track, { backgroundColor: p.well }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ width: `${Math.round(remaining * 100)}%`, height: 6, backgroundColor: color }} />
    </View>
  );
}

/** Process chip: "GMAW · 142 d left" or "SMAW · LAPSED", the bar, and the status in words. */
export function ProcessChip({ pc }: { pc: ProcessContinuity }) {
  const { p } = useBeadTheme();
  const c = statusColor(p, pc.status);
  return (
    <View style={[styles.chip, { borderColor: c, backgroundColor: p.panel }]} accessible accessibilityLabel={describeContinuity(pc)}>
      <Text style={[styles.chipText, tabular, { color: p.ink }]}>{chipText(pc)}</Text>
      <ContinuityBar remaining={pc.remaining} color={c} />
      <Text style={[styles.chipStatus, { color: c }]}>{STATUS_WORDS[pc.status]}</Text>
    </View>
  );
}

function spoken(wc: WelderContinuity): string {
  const head = `${wc.welder.name}, stamp ${wc.welder.stamp}`;
  if (wc.processes.length === 0) return `${head}. No qualified process yet.`;
  return `${head}. ${wc.processes.map(describeContinuity).join(' ')}`;
}

/** Board row: stamp ID, name and a wrapping set of process chips; one accessible button. */
export function WelderRow({ item, onPress }: { item: WelderContinuity; onPress: () => void }) {
  const { p } = useBeadTheme();
  const edge = statusColor(p, item.worstStatus);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken(item)}
      accessibilityHint="Opens the welder's continuity and ticket history"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? p.well : p.panel, borderColor: p.rule, borderStartColor: edge }]}
    >
      <View style={styles.head} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={[styles.stamp, { color: p.ink }]}>{item.welder.stamp}</Text>
        <Text style={[styles.name, { color: p.muted }]} numberOfLines={1}>{item.welder.name}</Text>
      </View>
      <View style={styles.chips} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {item.processes.length === 0 ? (
          <Text style={[styles.hint, { color: p.muted }]}>Add a qualified process to track continuity</Text>
        ) : item.processes.map((pc) => <ProcessChip key={pc.qualification.id} pc={pc} />)}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, width: '100%', marginVertical: 4, overflow: 'hidden' },
  chip: { borderWidth: 1.5, paddingHorizontal: space.s, paddingVertical: 6, minWidth: 132, flexGrow: 1 },
  chipText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '700' },
  chipStatus: { fontFamily: fonts.stamp, fontSize: 13, fontWeight: '900', letterSpacing: 1.4 },
  row: { borderWidth: 1, borderStartWidth: 8, padding: space.l, marginBottom: space.m, minHeight: MIN_TARGET, gap: space.s },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: space.m },
  stamp: { fontFamily: fonts.stamp, fontSize: 28, fontWeight: '900', letterSpacing: 1 },
  name: { fontFamily: fonts.body, fontSize: 16, flexShrink: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  hint: { fontFamily: fonts.body, fontSize: 15 },
});
