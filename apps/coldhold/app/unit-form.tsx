import { Pressable, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { PRESET_KEYS, PRESETS, type Preset } from '../src/domain/presets.ts';
import { t } from '../src/i18n';
import { useHold } from '../src/state/AppState';
import { Badge, Banner, Button, SectionLabel } from '../src/ui/components';
import { Choice, Field, Help, Label, LimitField } from '../src/ui/forms';
import { hapticSelection } from '../src/ui/haptics.ts';
import { Screen } from '../src/ui/Screen';
import { fonts, presetLook, radius, space, tileLabel, useHoldTheme, useStacked } from '../src/ui/theme.ts';
import { useUnitForm } from '../src/ui/useUnitForm.ts';
import { Text } from '../src/ui/Text';

const INTERVALS = [1, 2, 3, 4, 6, 8, 12, 24] as const;

function TypeTile({ preset, on, onPress }: { preset: Preset; on: boolean; onPress: () => void }) {
  const { p } = useHoldTheme();
  const look = presetLook(p, preset);
  const stacked = useStacked();
  const label = t(PRESET_KEYS[preset]);
  return (
    <Pressable
      testID={`type-${preset}`}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: on, selected: on }}
      onPress={() => { hapticSelection(); onPress(); }}
      style={[styles.tile, stacked && styles.tileStacked, { backgroundColor: on ? look.soft : p.panel, borderColor: on ? look.ink : p.rule }]}
    >
      <Badge look={look} size={44} />
      <Text style={[styles.tileText, { color: p.ink }]} {...(stacked ? null : tileLabel(label))}>{label}</Text>
    </Pressable>
  );
}

export default function UnitForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { units } = useHold();
  const existing = id ? units.find((u) => u.id === id) : undefined;
  const f = useUnitForm(existing);
  const stacked = useStacked();
  const degree = `°${f.scale}`;
  const intervals = [...new Set([...INTERVALS, f.hours])].sort((a, b) => a - b);
  return (
    <Screen testID="unit-form" footer={(
      <View style={styles.footer}>
        {f.error ? <Banner tone="error" text={f.error} onDismiss={() => f.setError(null)} /> : null}
        <Button testID="save-unit" icon="save" label={t(existing ? 'common.save' : 'unitForm.add')} onPress={() => void f.save()} disabled={f.saving} />
      </View>
    )}>
      <Stack.Screen options={{ title: t(existing ? 'unitForm.edit' : 'unitForm.new') }} />
      <Label>{t('unitForm.type')}</Label>
      <View style={[styles.tiles, stacked && styles.tilesStacked]} accessibilityRole="radiogroup" accessibilityLabel={t('unitForm.type')}>
        {PRESETS.map((preset) => <TypeTile key={preset} preset={preset} on={f.preset === preset} onPress={() => f.choosePreset(preset)} />)}
      </View>
      <Field testID="unit-name" label={t('noun.unitName')} value={f.name} onChangeText={f.setName} placeholder={f.suggestedName || t('unitForm.namePlaceholder')} maxLength={60} returnKeyType="done" />

      <SectionLabel>{t('report.limits')}</SectionLabel>
      <LimitField testID="limit-max" label={t('unitForm.max')} unit={degree} value={f.max} onChange={f.setMax} onStep={(by) => f.step('max', by)} />
      <LimitField testID="limit-min" label={t('unitForm.min')} unit={degree} value={f.min} onChange={f.setMin} onStep={(by) => f.step('min', by)} />
      <Help>{`${t('suggest.caption')} ${t('unitForm.inclusive')}`}</Help>

      <SectionLabel>{t('unitForm.every')}</SectionLabel>
      <Choice testID="every" showLabel={false} label={t('unitForm.every')} value={String(f.hours)} onChange={(h) => f.setHours(Number(h))}
        options={intervals.map((h) => ({ value: String(h), label: t('unitForm.hours', { hours: h }) }))} />

      {existing ? <Button testID="delete-unit" style={styles.delete} kind="danger" icon="delete" label={t('unitForm.delete')} onPress={() => void f.remove()} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: space.s, marginBottom: space.l },
  tilesStacked: { flexDirection: 'column' },
  tileStacked: { flex: 0, minHeight: 60, flexDirection: 'row', justifyContent: 'flex-start', gap: space.m, padding: space.m },
  tile: { flex: 1, minHeight: 108, alignItems: 'center', justifyContent: 'center', gap: space.s, padding: space.s, borderWidth: 1.5, borderRadius: radius.card },
  tileText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  footer: { gap: 0 },
  delete: { marginTop: space.xxl },
});
