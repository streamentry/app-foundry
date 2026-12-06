import { useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View, type TextInputProps } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Icon, type IconName } from '@foundry/icons';
import { dateKey, fromDateKey } from '../domain/index.ts';
import { IconButton } from './components';
import { hapticSelection } from './haptics';
import { useReduceMotion } from './motion';
import { MIN_TARGET, RADIUS, space, tabular, useLedgerTheme } from './theme';

export type FieldProps = TextInputProps & { label: string; help?: string; error?: string | null; icon?: IconName };

export function Field({ label, help, error, icon, style, ...input }: FieldProps) {
  const { p } = useLedgerTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={[styles.inputWrap, { backgroundColor: p.panel, borderColor: error ? p.question : p.rule }, input.multiline ? styles.multiline : null]}>
        {icon ? <Icon name={icon} size={20} color={p.muted} style={styles.fieldIcon} /> : null}
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={help}
          placeholderTextColor={p.muted}
          style={[styles.input, { color: p.ink }, input.multiline ? styles.inputMulti : null, style]}
          {...input}
        />
      </View>
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.question }]}>{error}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

interface ChipProps { readonly label: string; readonly on: boolean; readonly onPress: () => void; readonly icon?: IconName; readonly hint?: string }

/** A selectable chip that gives a 120 ms spring on selection, run on the UI thread. */
export function Chip({ label, on, onPress, icon, hint }: ChipProps) {
  const { p } = useLedgerTheme();
  const reduce = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const press = () => {
    if (!on) hapticSelection();
    if (!reduce) {
      Animated.sequence([
        Animated.timing(scale, { toValue: 0.94, duration: 40, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, speed: 40, bounciness: 8, useNativeDriver: true }),
      ]).start();
    }
    onPress();
  };
  const fg = on ? p.onAccent : p.ink;
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={label}
        accessibilityHint={hint}
        accessibilityState={{ checked: on }}
        onPress={press}
        style={[styles.chip, { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.accent : p.panel }]}
      >
        {icon ? <Icon name={icon} size={16} color={fg} weight="semibold" /> : null}
        <Text style={[styles.chipText, { color: fg }]}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

export function Choice<T extends string>({ label, options, value, onChange, labels, help }: {
  label: string; options: readonly T[]; value: T; onChange: (v: T) => void; labels: Readonly<Record<T, string>>; help?: string;
}) {
  const { p } = useLedgerTheme();
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={styles.chips}>
        {options.map((o) => <Chip key={o} label={labels[o]} on={o === value} onPress={() => onChange(o)} />)}
      </View>
      {help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

export function DateField({ label, value, onChange, maximumDate, clearable = false }: {
  label: string; value: string | null; onChange: (v: string | null) => void; maximumDate?: Date; clearable?: boolean;
}) {
  const { p, dark } = useLedgerTheme();
  const [open, setOpen] = useState(false);
  const current = value ? fromDateKey(value) : new Date();
  const handle = (event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (event.type === 'set' && picked) onChange(dateKey(picked));
  };
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={styles.dateRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value ?? 'not set'}`}
          accessibilityHint="Opens a date picker"
          onPress={() => setOpen((v) => !v)}
          style={[styles.inputWrap, styles.dateButton, { backgroundColor: p.panel, borderColor: p.rule }]}
        >
          <Icon name="calendar" size={20} color={p.accent} weight="semibold" />
          <Text style={[styles.dateText, tabular, { color: value ? p.ink : p.muted }]}>{value ?? 'Choose date'}</Text>
        </Pressable>
        {clearable && value ? <IconButton icon="close" label={`Clear ${label}`} onPress={() => { setOpen(false); onChange(null); }} /> : null}
      </View>
      {open ? (
        <DateTimePicker
          value={current}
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

/** A label with an on/off switch in a row at least 56pt tall. */
export function Toggle({ label, value, onChange, help }: { label: string; value: boolean; onChange: (v: boolean) => void; help?: string }) {
  const { p } = useLedgerTheme();
  return (
    <View style={styles.field}>
      <View style={[styles.toggleRow, { borderColor: p.rule }]}>
        <Text style={[styles.toggleText, { color: p.ink }]}>{label}</Text>
        <Switch
          accessibilityLabel={label}
          value={value}
          onValueChange={(v) => { hapticSelection(); onChange(v); }}
          trackColor={{ true: p.accent, false: p.rule }}
        />
      </View>
      {help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

/** Minus and plus keys around a typed value, so a quantity can be nudged without opening the keyboard. */
export function Stepper({ label, value, onChange, onStep, unit, help, error }: {
  label: string; value: string; onChange: (v: string) => void; onStep: (direction: 1 | -1) => void; unit: string; help?: string; error?: string | null;
}) {
  const { p } = useLedgerTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={styles.stepRow}>
        <IconButton icon="decrement" label={`Decrease ${label}`} onPress={() => onStep(-1)} />
        <View style={[styles.inputWrap, styles.stepInput, { backgroundColor: p.panel, borderColor: error ? p.question : p.rule }]}>
          <TextInput
            accessibilityLabel={label}
            value={value}
            onChangeText={onChange}
            keyboardType="decimal-pad"
            maxLength={9}
            style={[styles.input, tabular, styles.stepText, { color: p.ink }]}
          />
          <Text style={[styles.unit, { color: p.muted }]}>{unit}</Text>
        </View>
        <IconButton icon="increment" label={`Increase ${label}`} onPress={() => onStep(1)} />
      </View>
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.question }]}>{error}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: space.l },
  label: { fontSize: 16, fontWeight: '600', marginBottom: space.s },
  inputWrap: { minHeight: MIN_TARGET + 6, borderWidth: 1, borderRadius: RADIUS.chip, paddingHorizontal: space.m, flexDirection: 'row', alignItems: 'center', gap: space.s },
  multiline: { minHeight: 96, alignItems: 'flex-start', paddingTop: space.s },
  fieldIcon: { marginEnd: 2 },
  input: { flex: 1, fontSize: 17, minHeight: MIN_TARGET },
  inputMulti: { minHeight: 80, textAlignVertical: 'top', paddingTop: 4 },
  help: { fontSize: 14, lineHeight: 20, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: MIN_TARGET, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.m, borderWidth: 1, borderRadius: RADIUS.chip },
  chipText: { fontSize: 15, fontWeight: '600' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  dateButton: { flex: 1 },
  dateText: { fontSize: 17 },
  toggleRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  toggleText: { flex: 1, fontSize: 17 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  stepInput: { flex: 1 },
  stepText: { textAlign: 'center', fontWeight: '600' },
  unit: { fontSize: 15 },
});
