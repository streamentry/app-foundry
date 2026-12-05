import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Icon, type IconName } from '@foundry/icons';
import { dateKey, fromDateKey } from '../domain/index.ts';
import { hapticSelection } from './haptics';
import { fonts, MIN_TARGET, space, tabular, useLiftTheme } from './theme';

export function Field({ label, help, error, icon, ...input }: TextInputProps & { label: string; help?: string; error?: string | null; icon?: IconName }) {
  const { p } = useLiftTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={[styles.inputRow, { backgroundColor: p.panel, borderColor: error ? p.fix : p.rule }, input.multiline ? styles.multiline : null]}>
        {icon ? <Icon name={icon} size={19} color={p.muted} style={styles.leading} /> : null}
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={help}
          placeholderTextColor={p.muted}
          style={[styles.input, { color: p.ink }, input.multiline ? styles.multilineInput : null]}
          {...input}
        />
      </View>
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.fix }]}>{error}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

/** A warning under a field: a symbol and words, never colour alone. It never blocks a save. */
export function FieldWarning({ text }: { text: string }) {
  const { p } = useLiftTheme();
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.warning}>
      <Icon name="warning" size={18} color={p.watch} weight="semibold" />
      <Text style={[styles.warningText, { color: p.watch }]}>{text}</Text>
    </View>
  );
}

export function Choice<T extends string>({ label, options, value, onChange, labels, help }: {
  label: string; options: readonly T[]; value: T; onChange: (v: T) => void; labels: Readonly<Record<T, string>>; help?: string;
}) {
  const { p } = useLiftTheme();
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
              onPress={() => { if (!on) hapticSelection(); onChange(o); }}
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

export function DateField({ label, value, onChange, maximumDate }: { label: string; value: string; onChange: (v: string) => void; maximumDate?: Date }) {
  const { p, dark } = useLiftTheme();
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
        style={[styles.inputRow, styles.dateButton, { backgroundColor: p.panel, borderColor: p.rule }]}
      >
        <Icon name="calendar" size={20} color={p.accent} weight="semibold" />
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
  inputRow: { minHeight: MIN_TARGET + 6, borderWidth: 1, borderRadius: 12, paddingHorizontal: space.m, flexDirection: 'row', alignItems: 'center', gap: space.s },
  leading: { marginEnd: 2 },
  input: { flex: 1, minHeight: MIN_TARGET, fontSize: 17, fontFamily: fonts.body },
  multiline: { alignItems: 'flex-start', minHeight: 96, paddingTop: space.s },
  multilineInput: { textAlignVertical: 'top', minHeight: 80 },
  help: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: space.xs },
  warning: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginTop: -space.s, marginBottom: space.l },
  warningText: { flex: 1, fontFamily: fonts.heading, fontSize: 14, fontWeight: '700', lineHeight: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: 10 },
  chipText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
  dateButton: { justifyContent: 'flex-start' },
  dateText: { fontFamily: fonts.body, fontSize: 17 },
});
