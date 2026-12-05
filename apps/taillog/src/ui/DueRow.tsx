import { Pressable, StyleSheet, Text, View } from 'react-native';
import { dueLines, dueSpoken, dueWhen, STARTER_CAPTION, STATUS_WORD, unsetText, type ItemDue } from '../domain';
import { MIN_TARGET, radius, space, statusColor, tabular, useTailTheme } from './theme';

/** One "next due" row: a status bar on the leading edge, the status in words, and what is left. One accessible button. */
export function DueRow({ due, onPress }: { due: ItemDue; onPress: () => void }) {
  const { p } = useTailTheme();
  const c = statusColor(p, due.status);
  const lines = dueLines(due);
  const both = due.hours !== null && due.date !== null;
  const spoken = `${dueSpoken(due)}${due.item.starter ? ` ${STARTER_CAPTION}.` : ''}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityHint="Opens this item"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? p.well : p.panel, borderColor: p.rule }]}
    >
      <View style={[styles.bar, { backgroundColor: c }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden />
      <View style={styles.body} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={styles.top}>
          <Text style={[styles.name, { color: p.ink }]}>{due.item.name}</Text>
          <Text style={[styles.word, { color: c }]}>{STATUS_WORD[due.status]}</Text>
        </View>
        {lines.length > 0 ? (
          <View style={styles.figures}>
            {lines.map((line, i) => (
              <Text key={line} style={[i === 0 ? styles.first : styles.second, tabular, { color: i === 0 ? c : p.muted }]}>
                {line}{i === 0 && both ? ' · comes first' : ''}
              </Text>
            ))}
          </View>
        ) : (
          <Text style={[styles.unset, { color: p.muted }]}>{unsetText(due)}</Text>
        )}
        {lines.length > 0 ? <Text style={[styles.when, tabular, { color: p.muted }]}>Due {dueWhen(due)}</Text> : null}
        {due.item.starter ? <Text style={[styles.starter, { color: p.muted }]}>{STARTER_CAPTION}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderWidth: 1, borderRadius: radius, overflow: 'hidden', marginBottom: space.s, minHeight: MIN_TARGET + 20 },
  bar: { width: 8 },
  body: { flex: 1, padding: space.m, gap: 2 },
  top: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: space.m },
  name: { fontSize: 17, fontWeight: '700', flexShrink: 1 },
  word: { fontSize: 13, fontWeight: '800', letterSpacing: 1.1 },
  figures: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.l, marginTop: 2 },
  first: { fontSize: 24, lineHeight: 30 },
  second: { fontSize: 18, lineHeight: 30 },
  unset: { fontSize: 15, lineHeight: 21, marginTop: 2 },
  when: { fontSize: 14, lineHeight: 20 },
  starter: { fontSize: 13, lineHeight: 18, marginTop: 2, fontStyle: 'italic' },
});
