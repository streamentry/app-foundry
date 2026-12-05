import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { KIND_LABELS, LIMIT_SUGGESTIONS, SUGGESTION_CAPTION, UNIT_KINDS } from '../src/domain/units.ts';
import { useHold } from '../src/state/AppState';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { Choice, Field, SIGNED_DECIMAL_KEYBOARD } from '../src/ui/forms';
import { useUnitForm } from '../src/ui/useUnitForm.ts';
import { fonts, MIN_TARGET, space, useHoldTheme } from '../src/ui/theme.ts';

export default function UnitForm() {
  const { p } = useHoldTheme();
  const { id, kind: kindParam } = useLocalSearchParams<{ id?: string; kind?: string }>();
  const { units } = useHold();
  const existing = id ? units.find((u) => u.id === id) : undefined;
  const f = useUnitForm(existing, kindParam === 'hot' ? 'hot' : 'cold');

  return (
    <Screen footer={<Button label={existing ? 'Save changes' : 'Add unit'} onPress={() => void f.save()} disabled={f.saving} />}>
      {f.error ? <Banner tone="error" text={f.error} onDismiss={() => f.setError(null)} /> : null}
      <Field label="Name" value={f.name} onChangeText={f.setName} placeholder="Walk-in cooler" maxLength={60} autoFocus={!existing} />
      <Choice label="Kind" options={UNIT_KINDS} value={f.kind} onChange={f.setKind} labels={KIND_LABELS} />

      <SectionLabel>{`Limits in °${f.scale}`}</SectionLabel>
      <Body muted>You set the limits. A unit with no limit cannot record readings. Readings are stored to 0.1 °C and compared with these limits exactly; a reading equal to a limit is in range.</Body>
      <Field label={`Minimum °${f.scale} (optional)`} value={f.min} onChangeText={f.setMin} keyboardType={SIGNED_DECIMAL_KEYBOARD} placeholder="Leave empty for no minimum" maxLength={6} />
      <Field label={`Maximum °${f.scale} (optional)`} value={f.max} onChangeText={f.setMax} keyboardType={SIGNED_DECIMAL_KEYBOARD} placeholder="Leave empty for no maximum" maxLength={6} />
      <Text style={[styles.caption, { color: p.muted }]}>Starting points, tap to fill. {SUGGESTION_CAPTION}</Text>
      <View style={styles.chips}>
        {LIMIT_SUGGESTIONS.map((s, i) => (
          <Pressable key={s.label} accessibilityRole="button" accessibilityLabel={`${s.label}. ${SUGGESTION_CAPTION}`} onPress={() => f.applyChip(i)}
            style={[styles.chip, { borderColor: p.rule, backgroundColor: p.panel }]}>
            <Text style={[styles.chipText, { color: p.ink }]}>{s.label}</Text>
          </Pressable>
        ))}
      </View>

      <SectionLabel>Checks</SectionLabel>
      <Field label="Check every (hours)" value={f.hours} onChangeText={f.setHours} keyboardType="number-pad" maxLength={2}
        help="The unit shows DUE NOW once this many hours have passed since its last reading (1 to 24)." />

      {existing ? <Button kind="danger" label="Delete unit" hint="Also deletes its readings" onPress={() => void f.remove()} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  caption: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginBottom: space.s },
  chips: { gap: space.s, marginBottom: space.l },
  chip: { minHeight: MIN_TARGET + 4, justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: 10 },
  chipText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
});
