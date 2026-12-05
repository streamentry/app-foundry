import { useState } from 'react';
import {
  InputAccessoryView, Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps,
} from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { dateKey, fromDateKey } from '../domain/model';
import { hapticSelection } from './haptics';
import { FIELD_HEIGHT, fonts, MIN_TARGET, RADIUS, space, tabular, useCoilTheme } from './theme';

/** nativeID shared by every numeric field so the iOS decimal pad gets a "Done" accessory. */
export const DONE_ID = 'coilnote-done';

/** Renders the iOS keyboard accessory once per screen that has numeric fields. */
export function DoneAccessory() {
  const { p } = useCoilTheme();
  if (Platform.OS !== 'ios') return null;
  return (
    <InputAccessoryView nativeID={DONE_ID}>
      <View style={[styles.accessory, { backgroundColor: p.well, borderTopColor: p.rule }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Done" onPress={Keyboard.dismiss} style={styles.accessoryButton}>
          <Text style={[styles.accessoryText, { color: p.accent }]}>Done</Text>
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}

export function Field({ label, help, error, ...input }: TextInputProps & { label: string; help?: string; error?: string | null }) {
  const { p } = useCoilTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        placeholderTextColor={p.muted}
        style={[styles.input, { color: p.ink, backgroundColor: p.panel, borderColor: error ? p.high : p.rule }, input.multiline ? styles.multiline : null]}
        {...input}
      />
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.high }]}>{error}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

/** A 56pt numeric field with large monospace digits and the unit written beside it. */
export function NumberField({ label, value, onChangeText, error, unit, help, placeholder }: {
  label: string; value: string; onChangeText: (v: string) => void; error?: string | null; unit: string; help?: string; placeholder?: string;
}) {
  const { p } = useCoilTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={[styles.numberRow, { backgroundColor: p.panel, borderColor: error ? p.high : p.rule }]}>
        <TextInput
          accessibilityLabel={`${label}, ${unit}`}
          accessibilityHint={help}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder ?? '—'}
          placeholderTextColor={p.muted}
          keyboardType="numbers-and-punctuation"
          inputAccessoryViewID={DONE_ID}
          autoCorrect={false}
          maxLength={8}
          selectTextOnFocus
          style={[styles.numberInput, tabular, { color: p.ink }]}
        />
        <Text style={[styles.unit, { color: p.muted }]}>{unit}</Text>
      </View>
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.high }]}>{error}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

export function Choice<T extends string>({ label, options, value, onChange, labels, help }: {
  label: string; options: readonly T[]; value: T; onChange: (v: T) => void; labels: Readonly<Record<T, string>>; help?: string;
}) {
  const { p } = useCoilTheme();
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
  const { p, dark } = useCoilTheme();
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
  input: { minHeight: FIELD_HEIGHT, borderWidth: 1, borderRadius: RADIUS, paddingHorizontal: space.m, fontSize: 17, fontFamily: fonts.body },
  multiline: { minHeight: 96, paddingTop: space.m, textAlignVertical: 'top' },
  numberRow: { minHeight: FIELD_HEIGHT, borderWidth: 1, borderRadius: RADIUS, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.m },
  numberInput: { flex: 1, minHeight: FIELD_HEIGHT, fontFamily: fonts.figure, fontSize: 26, fontWeight: '600' },
  unit: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600', marginStart: space.s },
  help: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: RADIUS },
  chipText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
  dateButton: { justifyContent: 'center' },
  dateText: { fontFamily: fonts.figure, fontSize: 17 },
  accessory: { minHeight: MIN_TARGET, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: space.l, borderTopWidth: StyleSheet.hairlineWidth },
  accessoryButton: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'flex-end' },
  accessoryText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
});
