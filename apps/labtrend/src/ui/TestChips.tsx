import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import type { Result, Test } from '../domain/index.ts';
import { type ChipDirection, directionWords, latestDirection } from '../domain/direction.ts';
import { Chip } from './fields';
import { hapticSelection } from './haptics';
import { MIN_TARGET, RADIUS, space, useLabTheme } from './theme';

/** The symbol for each latest direction. Unit changes and single results show none. */
const DIRECTION_ICON: Readonly<Record<ChipDirection, IconName | null>> = {
  up: 'chevronUp',
  down: 'chevronDown',
  same: 'decrement',
  unit: null,
};

/** A row of test chips that switches the chart, ending in an add-test chip. Scrolls sideways when there are many. */
export function TestChips({ tests, results, selectedId, onSelect, onAdd }: {
  tests: readonly Test[]; results: readonly Result[]; selectedId: string | null; onSelect: (id: string) => void; onAdd: () => void;
}) {
  const { p } = useLabTheme();
  const directions = useMemo(
    () => new Map(tests.map((t) => [t.id, latestDirection(results, t.id)] as const)),
    [tests, results],
  );
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Tests">
      {tests.map((t) => {
        const d = directions.get(t.id) ?? null;
        return (
          <Chip
            key={t.id}
            label={t.name}
            on={t.id === selectedId}
            onPress={() => onSelect(t.id)}
            icon={d ? DIRECTION_ICON[d] ?? undefined : undefined}
            accessibilityLabel={d ? `${t.name}, ${directionWords(d)}` : undefined}
          />
        );
      })}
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
