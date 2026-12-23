import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View, type TextInputProps } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Icon, type IconName } from '@foundry/icons';
import { dateKey, fromDateKey, type DateKey } from '../domain/dates.ts';
import { t } from '../i18n';
import { IconButton } from './components';
import { dayFull, DISPLAY, minuteClock } from './format.ts';
import { hapticSelection } from './haptics.ts';
import { fonts, MIN_TARGET, radius, space, tabular, useHoldTheme } from './theme.ts';
import { Text, TextInput } from './Text';

/** Keyboard that offers a minus sign for freezer temperatures on both platforms. */
const SIGNED_DECIMAL_KEYBOARD = Platform.select<TextInputProps['keyboardType']>({ ios: 'numbers-and-punctuation', default: 'numeric' });

export function Label({ children }: { children: string }) {
  const { p } = useHoldTheme();
  return <Text style={[styles.label, { color: p.ink }]}>{children}</Text>;
}

export function Help({ children, error = false }: { children: string; error?: boolean }) {
  const { p } = useHoldTheme();
  return <Text accessibilityLiveRegion={error ? 'polite' : 'none'} style={[styles.help, { color: error ? p.out : p.muted }]}>{children}</Text>;
}

export function Field({ label, help, ...input }: TextInputProps & { label: string; help?: string }) {
  const { p } = useHoldTheme();
  return (
    <View style={styles.field}>
      <Label>{label}</Label>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        placeholderTextColor={p.muted}
        style={[styles.input, { color: p.ink, backgroundColor: p.panel, borderColor: p.rule }, input.multiline ? styles.multiline : null]}
        {...input}
      />
      {help ? <Help>{help}</Help> : null}
    </View>
  );
}

export interface Option<T extends string> { readonly value: T; readonly label: string; readonly icon?: IconName }

/** One choice from a few, as wrapping chips. `label` is spoken even when it is not shown. */
export function Choice<T extends string>({ label, options, value, onChange, showLabel = true, testID }: {
  label: string; options: readonly Option<T>[]; value: T | null; onChange: (v: T) => void; showLabel?: boolean; testID?: string;
}) {
  const { p } = useHoldTheme();
  return (
    <View style={showLabel ? styles.field : null}>
      {showLabel ? <Label>{label}</Label> : null}
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((o) => {
          const on = o.value === value;
          const color = on ? p.onAccent : p.ink;
          return (
            <Pressable
              key={o.value}
              testID={testID ? `${testID}-${o.value}` : undefined}
              accessibilityRole="radio"
              accessibilityLabel={o.label}
              accessibilityState={{ checked: on, selected: on }}
              onPress={() => {
                if (!on) hapticSelection();
                onChange(o.value);
              }}
              style={({ pressed }) => [styles.chip, { backgroundColor: on ? p.accent : p.well, opacity: pressed ? 0.8 : 1 }]}
            >
              {o.icon ? <Icon name={o.icon} size={17} color={color} weight="semibold" /> : null}
              <Text style={[styles.chipText, { color }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Minus, number, plus. Each button says what it changes; the number is announced when it changes. */
export function Stepper({ label, value, min, max, onChange, testID }: {
  label: string; value: number; min: number; max: number; onChange: (v: number) => void; testID?: string;
}) {
  const { p } = useHoldTheme();
  const step = (by: number) => {
    const next = Math.min(max, Math.max(min, value + by));
    if (next !== value) { hapticSelection(); onChange(next); }
  };
  return (
    <View
      style={[styles.stepper, { backgroundColor: p.well }]}
    >
      <IconButton testID={testID ? `${testID}-minus` : undefined} icon="decrement" tone="ink" disabled={value <= min} label={t('common.less', { label })} onPress={() => step(-1)} />
      <Text testID={testID ? `${testID}-value` : undefined} accessibilityLabel={`${label}, ${value}`} accessibilityLiveRegion="polite" style={[styles.stepValue, tabular, { color: p.ink }]}>{value}</Text>
      <IconButton testID={testID ? `${testID}-plus` : undefined} icon="increment" tone="ink" disabled={value >= max} label={t('common.more', { label })} onPress={() => step(1)} />
    </View>
  );
}

/** A temperature limit typed or nudged in the reader's scale; empty means that side is open. */
export function LimitField({ label, value, onChange, onStep, unit, testID }: {
  label: string; value: string; onChange: (v: string) => void; onStep: (by: 1 | -1) => void; unit: string; testID: string;
}) {
  const { p } = useHoldTheme();
  return (
    <View style={styles.limit}>
      <Text style={[styles.limitLabel, { color: p.ink }]}>{label}</Text>
      <View style={[styles.stepper, { backgroundColor: p.well }]}>
        <IconButton testID={`${testID}-minus`} icon="decrement" tone="ink" label={t('common.less', { label })} onPress={() => onStep(-1)} />
        <TextInput
          testID={testID}
          accessibilityLabel={`${label} ${unit}`}
          value={value}
          onChangeText={onChange}
          keyboardType={SIGNED_DECIMAL_KEYBOARD}
          returnKeyType="done"
          placeholder={t('limits.open')}
          placeholderTextColor={p.muted}
          maxLength={6}
          selectTextOnFocus
          style={[styles.limitInput, tabular, { color: p.ink }]}
        />
        <Text style={[styles.limitUnit, { color: p.muted }]}>{value === '' ? '' : unit}</Text>
        <IconButton testID={`${testID}-plus`} icon="increment" tone="ink" label={t('common.more', { label })} onPress={() => onStep(1)} />
      </View>
    </View>
  );
}

function PickerButton({ label, value, icon, open, onPress, testID }: { label: string; value: string; icon: IconName; open: boolean; onPress: () => void; testID?: string }) {
  const { p } = useHoldTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value}`}
      accessibilityState={{ expanded: open }}
      onPress={onPress}
      style={({ pressed }) => [styles.picker, { opacity: pressed ? 0.7 : 1 }]}
    >
      <Icon name={icon} size={20} color={p.accent} />
      <Text style={[styles.pickerLabel, { color: p.ink }]}>{label}</Text>
      <Text style={[styles.pickerValue, tabular, { color: p.accent }]}>{value}</Text>
    </Pressable>
  );
}

const atMinute = (minute: number): Date => new Date(2026, 0, 15, Math.floor(minute / 60), minute % 60);

/** A date or a time of day on one row; the system picker opens under it on iOS and as a dialog on Android. */
export function DateField({ label, value, onChange, maximumDate, testID }: { label: string; value: DateKey; onChange: (v: DateKey) => void; maximumDate?: Date; testID?: string }) {
  return (
    <PickerRow label={label} text={dayFull(value)} icon="calendar" mode="date" date={fromDateKey(value)} maximumDate={maximumDate} onPick={(d) => onChange(dateKey(d))} testID={testID} />
  );
}

export function TimeField({ label, minute, onChange, testID }: { label: string; minute: number; onChange: (minute: number) => void; testID?: string }) {
  return (
    <PickerRow label={label} text={minuteClock(minute)} icon="clock" mode="time" date={atMinute(minute)} onPick={(d) => onChange(d.getHours() * 60 + d.getMinutes())} testID={testID} />
  );
}

function PickerRow({ label, text, icon, mode, date, maximumDate, onPick, testID }: {
  label: string; text: string; icon: IconName; mode: 'date' | 'time'; date: Date; maximumDate?: Date; onPick: (d: Date) => void; testID?: string;
}) {
  const { p, dark } = useHoldTheme();
  const [open, setOpen] = useState(false);
  const ios = Platform.OS === 'ios';
  const handle = (event: DateTimePickerEvent, picked?: Date) => {
    if (!ios) setOpen(false);
    if (event.type === 'set' && picked) onPick(picked);
  };
  return (
    <View>
      <PickerButton label={label} value={text} icon={icon} open={open} onPress={() => setOpen((v) => !v)} testID={testID} />
      {open ? (
        <DateTimePicker
          value={date}
          mode={mode}
          display={ios ? (mode === 'date' ? 'inline' : 'spinner') : 'default'}
          locale={DISPLAY.locale}
          is24Hour={DISPLAY.hour24}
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
  label: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, fontWeight: '600', marginBottom: space.s },
  input: { minHeight: 52, borderWidth: 1, borderRadius: radius.control, paddingHorizontal: space.l, paddingVertical: space.s, fontSize: 18, fontFamily: fonts.body },
  multiline: { minHeight: 88, paddingTop: space.m, textAlignVertical: 'top' },
  help: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: space.xs + 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, paddingVertical: space.s, borderRadius: radius.control },
  chipText: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600', flexShrink: 1 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: MIN_TARGET / 2 },
  stepValue: { minWidth: 32, textAlign: 'center', fontFamily: fonts.figure, fontSize: 20, fontWeight: '700' },
  limit: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.m, rowGap: space.xs, marginBottom: space.s },
  limitLabel: { flexGrow: 1, flexShrink: 1, flexBasis: 110, fontFamily: fonts.body, fontSize: 17, lineHeight: 23, fontWeight: '500' },
  limitInput: { minWidth: 76, minHeight: MIN_TARGET, textAlign: 'center', fontFamily: fonts.figure, fontSize: 20, fontWeight: '700', paddingVertical: 0 },
  limitUnit: { minWidth: 24, fontFamily: fonts.body, fontSize: 15 },
  picker: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.m },
  pickerLabel: { flex: 1, fontFamily: fonts.body, fontSize: 17, lineHeight: 23 },
  pickerValue: { fontFamily: fonts.body, fontSize: 17, fontWeight: '600' },
});
