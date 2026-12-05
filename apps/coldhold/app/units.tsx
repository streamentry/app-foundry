import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BOARD_WORDS } from '../src/domain/board.ts';
import { KIND_LABELS } from '../src/domain/units.ts';
import { useHold } from '../src/state/AppState';
import { Body, Button, Heading, Screen, StatusTag } from '../src/ui/components';
import { limitsCaption } from '../src/ui/describe.ts';
import { fonts, MIN_TARGET, space, useHoldTheme } from '../src/ui/theme.ts';

export default function Units() {
  const { p } = useHoldTheme();
  const { board, scale } = useHold();
  return (
    <Screen footer={<Button label="Add a unit" onPress={() => router.push('/unit-form')} />}>
      <Heading title="Units" note="Name, kind, limits and check interval for each fridge, freezer, prep rail and hot-holding unit." />
      {board.length === 0 ? <Body muted>No units yet. Add your first fridge from the board, or tap Add a unit.</Body> : null}
      {board.map((row) => (
        <Pressable
          key={row.unit.id}
          accessibilityRole="button"
          accessibilityLabel={`${row.unit.name}, ${KIND_LABELS[row.unit.kind]}. ${limitsCaption(row, scale)}. Every ${row.unit.intervalHours} hours. Status ${BOARD_WORDS[row.status]}. Double tap to edit.`}
          onPress={() => router.push({ pathname: '/unit-form', params: { id: row.unit.id } })}
          style={({ pressed }) => [styles.row, { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.85 : 1 }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: p.ink }]}>{row.unit.name}</Text>
            <Text style={[styles.meta, { color: p.muted }]}>
              {KIND_LABELS[row.unit.kind]} · {limitsCaption(row, scale)} · every {row.unit.intervalHours} h
            </Text>
          </View>
          {row.status === 'noLimits' ? <StatusTag status="noLimits" /> : null}
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 24, flexDirection: 'row', alignItems: 'center', gap: space.m, borderWidth: 1, borderRadius: 12, padding: space.m, marginBottom: space.s },
  name: { fontFamily: fonts.body, fontSize: 18, fontWeight: '700' },
  meta: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: 2 },
});
