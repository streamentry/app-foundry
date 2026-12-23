import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { MAX_INITIALS_INPUT } from '../../domain/text.ts';
import { t } from '../../i18n';
import type { InitialsField } from './useInitials.ts';
import { fonts, MIN_TARGET, radius, space, useHoldTheme, useStacked } from '../theme.ts';
import { Text, TextInput, type InputRef } from '../Text';

/** Who is signing: a short field, plus one tap for the people who recorded lately on this device. */
export function InitialsBar({ field, staff }: { field: InitialsField; staff: readonly string[] }) {
  const { p } = useHoldTheme();
  const { value, change, error } = field;
  const stacked = useStacked();
  const input = useRef<InputRef>(null);
  useEffect(() => { if (error) input.current?.focus(); }, [error]);
  const current = value.trim().toUpperCase();
  const others = staff.filter((s) => s !== current).slice(0, 3);
  return (
    <View>
      {error ? <Text accessibilityRole="alert" style={[styles.error, { color: p.out }]}>{error}</Text> : null}
      <View style={[styles.row, stacked && styles.rowStacked]}>
        <View style={[styles.box, stacked && styles.boxStacked, { backgroundColor: p.panel, borderColor: error ? p.out : p.rule }]}>
          <Icon name="person" size={18} color={error ? p.out : p.muted} />
          <TextInput
            ref={input}
            testID="initials"
            accessibilityLabel={t('field.initials')}
            value={value}
            onChangeText={change}
            placeholder={t('field.initials')}
            placeholderTextColor={p.muted}
            maxLength={MAX_INITIALS_INPUT}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="done"
            style={[styles.input, { color: p.ink }]}
          />
        </View>
        {others.map((s) => (
          <Pressable key={s} testID={`staff-${s}`} accessibilityRole="button" accessibilityLabel={t('field.useInitials', { initials: s })} onPress={() => change(s)}
            style={({ pressed }) => [styles.chip, { backgroundColor: p.well, opacity: pressed ? 0.6 : 1 }]}>
            <Text style={[styles.chipText, { color: p.ink }]}>{s}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  error: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, fontWeight: '600', marginBottom: space.xs },
  row: { flexDirection: 'row', gap: space.s, alignItems: 'center' },
  rowStacked: { flexWrap: 'wrap' },
  boxStacked: { flexBasis: '100%' },
  box: { flex: 1, minHeight: MIN_TARGET, flexDirection: 'row', alignItems: 'center', gap: space.s, paddingHorizontal: space.m, borderWidth: 1, borderRadius: radius.control },
  input: { flex: 1, minHeight: MIN_TARGET, fontFamily: fonts.body, fontSize: 17, fontWeight: '600', paddingVertical: 0 },
  chip: { minHeight: MIN_TARGET, minWidth: MIN_TARGET + 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.m, borderRadius: radius.control },
  chipText: { fontFamily: fonts.body, fontSize: 16, fontWeight: '700' },
});
