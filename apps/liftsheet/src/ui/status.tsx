import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { DECISION_WORDS, GRADE_WORDS, type Decision, type Grade } from '../domain/index.ts';
import { DECISION_ICON, decisionColor, GRADE_ICON, gradeColor, STATE_WORD, space, tabular, useLiftTheme } from './theme';

/** A state in words with a symbol and an outlined frame; colour only reinforces them. */
export function StateTag({ word, icon, color }: { word: string; icon: Parameters<typeof Icon>[0]['name']; color: string }) {
  return (
    <View style={[styles.tag, { borderColor: color }]}>
      <Icon name={icon} size={14} color={color} weight="bold" />
      <Text style={[styles.tagText, { color }]}>{word}</Text>
    </View>
  );
}

export function GradeTag({ grade }: { grade: Grade }) {
  const { p } = useLiftTheme();
  return <StateTag word={GRADE_WORDS[grade]} icon={GRADE_ICON[grade]} color={gradeColor(p, grade)} />;
}

export function DecisionTag({ decision }: { decision: Decision }) {
  const { p } = useLiftTheme();
  return <StateTag word={DECISION_WORDS[decision]} icon={DECISION_ICON[decision]} color={decisionColor(p, decision)} />;
}

const SEGMENTS = ['ok', 'watch', 'fix'] as const;

/** Three segments sized by the number of OK, WATCH and FIX systems, with each count written under it beside its symbol. */
export function GradeBar({ counts }: { counts: Readonly<Record<Grade, number>> }) {
  const { p } = useLiftTheme();
  const total = counts.ok + counts.watch + counts.fix;
  const label = `${counts.ok} OK, ${counts.watch} watch, ${counts.fix} fix, ${counts.ungraded} not graded`;
  return (
    <View accessible accessibilityLabel={label} style={styles.bar}>
      <View style={[styles.track, { backgroundColor: p.well }]}>
        {total === 0 ? null : SEGMENTS.map((g) => (counts[g] > 0 ? <View key={g} style={{ flex: counts[g], backgroundColor: gradeColor(p, g) }} /> : null))}
      </View>
      <View style={styles.counts}>
        {SEGMENTS.map((g) => (
          <View key={g} style={styles.count}>
            <Icon name={GRADE_ICON[g]} size={15} color={gradeColor(p, g)} weight="bold" />
            <Text style={[styles.countText, tabular, { color: p.ink }]}>{counts[g]}</Text>
            <Text style={[styles.countWord, { color: p.muted }]}>{GRADE_WORDS[g]}</Text>
          </View>
        ))}
        {counts.ungraded > 0 ? (
          <View style={styles.count}>
            <Icon name="todo" size={15} color={p.muted} />
            <Text style={[styles.countText, tabular, { color: p.ink }]}>{counts.ungraded}</Text>
            <Text style={[styles.countWord, { color: p.muted }]}>LEFT</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1.5, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  tagText: { ...STATE_WORD, fontSize: 13, letterSpacing: 0.8 },
  bar: { gap: space.s },
  track: { height: 10, borderRadius: 5, overflow: 'hidden', flexDirection: 'row' },
  counts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.m, rowGap: space.xs },
  count: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  countText: { fontSize: 16, fontWeight: '800' },
  countWord: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8 },
});
