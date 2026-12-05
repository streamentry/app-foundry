import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { dateKey, fromDateKey } from '../domain/dates.ts';
import { hapticSelection } from './haptics.ts';
import { fonts, MIN_TARGET, space, tabular, useHoldTheme } from './theme.ts';

/** Keyboard that offers a minus sign for freezer temperatures on both platforms. */
export const SIGNED_DECIMAL_KEYBOARD = Platform.select<TextInputProps['keyboardType']>({ ios: 'numbers-and-punctuation', default: 'numeric' });

export function Field({ label, help, error, ...input }: TextInputProps & { label: string; help?: string; error?: string | null }) {
  const { p } = useHoldTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        placeholderTextColor={p.muted}
        style={[styles.input, { color: p.ink, backgroundColor: p.panel, borderColor: error ? p.out : p.rule }, input.multiline ? styles.multiline : null]}
        {...input}
      />
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.out }]}>{error}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

export function Choice<T extends string>({ label, options, value, onChange, labels, help }: {
  label: string; options: readonly T[]; value: T | null; onChange: (v: T) => void; labels: Readonly<Record<T, string>>; help?: string;
}) {
  const { p } = useHoldTheme();
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={styles.chips}>
        {options.map((o) => {
          const on = o === value;
          return (
            <Pressable
              key={o}
              accessibilityRole="radio"
              accessibilityLabel={labels[o]}
              accessibilityState={{ checked: on }}
              onPress={() => {
                if (!on) hapticSelection();
                onChange(o);
              }}
              style={[styles.chip, { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.accent : p.panel }]}
            >
              <Text style={[styles.chipText, { color: on ? p.onAccent : p.ink }]}>{labels[o]}</Text>
            </Pressable>
          );
        })}
      </View>
      {help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

export function DateField({ label, value, onChange, maximumDate }: {
  label: string; value: string; onChange: (v: string) => void; maximumDate?: Date;
}) {
  const { p, dark } = useHoldTheme();
  const [open, setOpen] = useState(false);
  const handle = (event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (event.type === 'set' && picked) onChange(dateKey(picked));
  };
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        accessibilityHint="Opens a date picker"
        onPress={() => setOpen((v) => !v)}
        style={[styles.input, styles.dateButton, { backgroundColor: p.panel, borderColor: p.rule }]}
      >
        <Text style={[styles.dateText, tabular, { color: p.ink }]}>{value}</Text>
      </Pressable>
      {open ? (
        <DateTimePicker
          value={fromDateKey(value)}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          themeVariant={dark ? 'dark' : 'light'}
          accentColor={p.accent}
          maximumDate={maximumDate}
          onChange={handle}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: space.l },
  label: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600', marginBottom: space.s },
  input: { minHeight: MIN_TARGET + 6, borderWidth: 1, borderRadius: 10, paddingHorizontal: space.m, fontSize: 18, fontFamily: fonts.body },
  multiline: { minHeight: 96, paddingTop: space.m, textAlignVertical: 'top' },
  help: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: MIN_TARGET + 4, justifyContent: 'center', paddingHorizontal: space.l, borderWidth: 1.5, borderRadius: 10 },
  chipText: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600' },
  dateButton: { justifyContent: 'center' },
  dateText: { fontFamily: fonts.figure, fontSize: 18 },
});
