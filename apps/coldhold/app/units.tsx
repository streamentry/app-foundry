import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '@foundry/icons';
import type { UnitRow } from '../src/domain/board.ts';
import { presetOf } from '../src/domain/presets.ts';
import { KIND_KEYS, UNIT_KINDS } from '../src/domain/units.ts';
import { t } from '../src/i18n';
import { useHold } from '../src/state/AppState';
import { Badge, Button, EmptyState, IconButton, SectionLabel } from '../src/ui/components';
import { limitsText } from '../src/ui/describe.ts';
import { Group } from '../src/ui/rows';
import { Screen } from '../src/ui/Screen';
import { fonts, presetLook, space, useHoldTheme } from '../src/ui/theme.ts';
import type { TempScale } from '../src/domain/temperature.ts';
import { Text } from '../src/ui/Text';

function UnitLine({ row, scale }: { row: UnitRow; scale: TempScale }) {
  const { p } = useHoldTheme();
  const { unit } = row;
  const meta = `${limitsText(unit, scale)} · ${t('units.every', { hours: unit.intervalHours })}`;
  return (
    <View style={styles.row}>
      <Pressable testID={`history-${unit.id}`} accessibilityRole="button" accessibilityLabel={`${unit.name}, ${meta}`} accessibilityHint={t('nav.history')}
        onPress={() => router.push({ pathname: '/history', params: { unitId: unit.id } })} style={({ pressed }) => [styles.main, { opacity: pressed ? 0.6 : 1 }]}>
        <Badge look={presetLook(p, presetOf(unit))} />
        <View style={styles.words}>
          <Text style={[styles.name, { color: p.ink }]}>{unit.name}</Text>
          <Text style={[styles.meta, { color: row.status === 'noLimits' ? p.due : p.muted }]}>{meta}</Text>
        </View>
        <Icon name="trend" size={20} color={p.muted} />
      </Pressable>
      <IconButton testID={`edit-${unit.id}`} icon="edit" label={t('units.edit', { name: unit.name })} onPress={() => router.push({ pathname: '/unit-form', params: { id: unit.id } })} />
    </View>
  );
}

export default function Units() {
  const { p } = useHoldTheme();
  const { board, scale } = useHold();
  const rows = [...board].sort((a, b) => a.unit.name.localeCompare(b.unit.name));
  return (
    <Screen testID="units" footer={<Button testID="add-unit" icon="add" label={t('unitForm.add')} onPress={() => router.push('/unit-form')} />}>
      {rows.length === 0 ? <EmptyState look={presetLook(p, 'fridge')} title={t('units.empty')} /> : null}
      {UNIT_KINDS.map((kind) => {
        const own = rows.filter((r) => r.unit.kind === kind);
        return own.length === 0 ? null : (
          <View key={kind}>
            <SectionLabel>{t(KIND_KEYS[kind])}</SectionLabel>
            <Group>{own.map((r) => <UnitLine key={r.unit.id} row={r} scale={scale} />)}</Group>
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingEnd: space.s },
  main: { flex: 1, minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingStart: space.l, paddingVertical: space.m },
  words: { flex: 1, gap: 1 },
  name: { fontFamily: fonts.body, fontSize: 17, lineHeight: 23, fontWeight: '600' },
  meta: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
});
