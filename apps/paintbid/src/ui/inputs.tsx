import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View, type TextInputProps } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Icon, type IconName } from '@foundry/icons';
import { dateKey, fromDateKey } from '../domain/index.ts';
import { IconButton } from './components';
import { hapticSelection } from './haptics';
import { useReduceMotion } from './motion';
import { fonts, MIN_TARGET, space, tabular, useBidTheme } from './theme';

export function Field({ label, help, error, icon, ...input }: TextInputProps & { label: string; help?: string; error?: string | null; icon?: IconName }) {
  const { p } = useBidTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={[styles.inputRow, { backgroundColor: p.panel, borderColor: error ? p.declined : p.rule }]}>
        {icon ? <Icon name={icon} size={20} color={p.muted} /> : null}
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={help}
          placeholderTextColor={p.muted}
          style={[styles.input, { color: p.ink }, input.multiline ? styles.multiline : null]}
          {...input}
        />
      </View>
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.declined }]}>{error}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

/** Large numeric entry for a measurement: big digits, unit shown at the end. */
export function MeasureField({ label, unit, value, onChangeText, placeholder }: {
  label: string; unit: string; value: string; onChangeText: (v: string) => void; placeholder: string;
}) {
  const { p } = useBidTheme();
  return (
    <View style={styles.measure}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={[styles.inputRow, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <TextInput
          accessibilityLabel={`${label} in ${unit}`}
          keyboardType="decimal-pad"
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={p.muted}
          maxLength={9}
          style={[styles.input, styles.measureInput, tabular, { color: p.ink }]}
        />
        <Text style={[styles.unit, { color: p.muted }]}>{unit}</Text>
      </View>
    </View>
  );
}

export function Choice<T extends string>({ label, options, value, onChange, labels, help, disabled = false }: {
  label: string; options: readonly T[]; value: T; onChange: (v: T) => void; labels: Readonly<Record<T, string>>; help?: string; disabled?: boolean;
}) {
  const { p } = useBidTheme();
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
              accessibilityState={{ checked: on, disabled }}
              disabled={disabled}
              onPress={() => { if (!on) hapticSelection(); onChange(o); }}
              style={[styles.chip, { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.accent : p.panel, opacity: disabled ? 0.5 : 1 }]}
            >
              {on ? <Icon name="save" size={16} color={p.onAccent} weight="bold" /> : null}
              <Text style={[styles.chipText, { color: on ? p.onAccent : p.ink }]}>{labels[o]}</Text>
            </Pressable>
          );
        })}
      </View>
      {help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const { p, dark } = useBidTheme();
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
        style={[styles.inputRow, { backgroundColor: p.panel, borderColor: p.rule }]}
      >
        <Icon name="calendar" size={20} color={p.muted} />
        <Text style={[styles.dateText, tabular, { color: p.ink }]}>{value}</Text>
      </Pressable>
      {open ? (
        <DateTimePicker
          value={fromDateKey(value)}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          themeVariant={dark ? 'dark' : 'light'}
          accentColor={p.accent}
          onChange={handle}
        />
      ) : null}
    </View>
  );
}

/** A minus, a value and a plus. The value pops for 120ms when it changes (instant with reduced motion). */
export function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const { p } = useBidTheme();
  const reduce = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduce) return;
    scale.setValue(1.18);
    Animated.timing(scale, { toValue: 1, duration: 120, easing: Easing.out(Easing.back(2)), useNativeDriver: true }).start();
  }, [value, reduce, scale]);
  const step = (delta: number) => {
    const next = Math.min(max, Math.max(min, value + delta));
    if (next !== value) { hapticSelection(); onChange(next); }
  };
  return (
    <View style={styles.stepper} accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}>
      <IconButton icon="decrement" label={`Fewer ${label}`} disabled={value <= min} onPress={() => step(-1)} />
      <Animated.Text style={[styles.stepValue, tabular, { color: p.ink, transform: [{ scale }] }]}>{value}</Animated.Text>
      <IconButton icon="increment" label={`More ${label}`} disabled={value >= max} onPress={() => step(1)} />
    </View>
  );
}

/** A switch row with a leading symbol. */
export function ToggleRow({ label, icon, value, onChange, children }: {
  label: string; icon: IconName; value: boolean; onChange: (v: boolean) => void; children?: React.ReactNode;
}) {
  const { p } = useBidTheme();
  return (
    <View style={[styles.toggle, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <View style={styles.toggleHead}>
        <Icon name={icon} size={22} color={value ? p.accent : p.muted} />
        <Text style={[styles.toggleLabel, { color: p.ink }]}>{label}</Text>
        <Switch
          accessibilityLabel={label}
          value={value}
          onValueChange={(v) => { hapticSelection(); onChange(v); }}
          trackColor={{ true: p.accent, false: p.rule }}
          thumbColor={p.panel}
        />
      </View>
      {value ? <View style={styles.toggleBody}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: space.l },
  measure: { flex: 1 },
  label: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600', marginBottom: space.s },
  inputRow: { minHeight: MIN_TARGET + 6, borderWidth: 1, borderRadius: 12, paddingHorizontal: space.m, flexDirection: 'row', alignItems: 'center', gap: space.s },
  input: { flex: 1, minHeight: MIN_TARGET, fontSize: 17, fontFamily: fonts.body },
  measureInput: { fontSize: 26, fontWeight: '700' },
  unit: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600' },
  multiline: { minHeight: 88, paddingTop: space.m, textAlignVertical: 'top' },
  help: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: MIN_TARGET, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: 999 },
  chipText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
  dateText: { fontFamily: fonts.body, fontSize: 17 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  stepValue: { minWidth: 28, textAlign: 'center', fontFamily: fonts.heading, fontSize: 20, fontWeight: '700' },
  toggle: { borderWidth: 1, borderRadius: 14, padding: space.m, marginBottom: space.s },
  toggleHead: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: MIN_TARGET },
  toggleLabel: { flex: 1, fontFamily: fonts.heading, fontSize: 17, fontWeight: '700' },
  toggleBody: { marginTop: space.s },
});
