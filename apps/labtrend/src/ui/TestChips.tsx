import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Icon } from '@foundry/icons';
import type { Test } from '../domain/index.ts';
import { Chip } from './fields';
import { hapticSelection } from './haptics';
import { MIN_TARGET, RADIUS, space, useLabTheme } from './theme';

/** A row of test chips that switches the chart, ending in an add-test chip. Scrolls sideways when there are many. */
export function TestChips({ tests, selectedId, onSelect, onAdd }: {
  tests: readonly Test[]; selectedId: string | null; onSelect: (id: string) => void; onAdd: () => void;
}) {
  const { p } = useLabTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Tests">
      {tests.map((t) => <Chip key={t.id} label={t.name} on={t.id === selectedId} onPress={() => onSelect(t.id)} />)}
      <Pressable
        accessibilityRole="button" accessibilityLabel="Add a test"
        onPress={() => { hapticSelection(); onAdd(); }}
        style={[styles.add, { borderColor: p.rule, backgroundColor: p.panel }]}
      >
        <Icon name="addCircle" size={18} color={p.accent} weight="semibold" />
        <Text style={[styles.addText, { color: p.accent }]}>Test</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: space.s, paddingHorizontal: 20, paddingVertical: space.xs, alignItems: 'center' },
  add: { minHeight: MIN_TARGET, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.m, borderWidth: 1, borderRadius: RADIUS.chip, borderStyle: 'dashed' },
  addText: { fontSize: 15, fontWeight: '600' },
});
