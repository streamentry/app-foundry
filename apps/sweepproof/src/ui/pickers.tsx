import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Icon, type IconName } from '@foundry/icons';
import { dateKey, fromDateKey } from '../domain/index.ts';
import { IconButton } from './controls';
import { formatClock, formatDate, minutesOfDay } from './format';
import { fonts, MIN_TARGET, space, tabular, useSweepTheme } from './theme';

interface PickerProps {
  label: string;
  icon: IconName;
  mode: 'date' | 'time';
  value: Date;
  display: string | null;
  placeholder: string;
  onPick: (d: Date) => void;
  onClear?: () => void;
  maximumDate?: Date;
}

/** One OS picker behind a labelled 48pt row. Android shows a dialog, iOS an inline picker. */
function PickerRow({ label, icon, mode, value, display, placeholder, onPick, onClear, maximumDate }: PickerProps) {
  const { p, dark } = useSweepTheme();
  const [open, setOpen] = useState(false);
  const handle = (event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (event.type === 'set' && picked) onPick(picked);
  };
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${display ?? 'not set'}`}
          accessibilityHint={mode === 'date' ? 'Opens a date picker' : 'Opens a time picker'}
          onPress={() => setOpen((v) => !v)}
          style={[styles.input, { backgroundColor: p.panel, borderColor: p.rule }]}
        >
          <Icon name={icon} size={20} color={p.accent} weight="semibold" />
          <Text style={[styles.text, tabular, { color: display ? p.ink : p.muted }]}>{display ?? placeholder}</Text>
        </Pressable>
        {onClear && display ? <IconButton icon="close" well={false} label={`Clear ${label}`} onPress={onClear} /> : null}
      </View>
      {open ? (
        <DateTimePicker
          value={value}
          mode={mode}
          display={Platform.OS === 'ios' ? (mode === 'date' ? 'inline' : 'spinner') : 'default'}
          themeVariant={dark ? 'dark' : 'light'}
          accentColor={p.accent}
          maximumDate={maximumDate}
          onChange={handle}
        />
      ) : null}
    </View>
  );
}

export function DateField({ label, value, onChange, maximumDate }: {
  label: string; value: string; onChange: (v: string) => void; maximumDate?: Date;
}) {
  return (
    <PickerRow
      label={label} icon="calendar" mode="date" value={fromDateKey(value)} display={formatDate(value)}
      placeholder="Choose date" onPick={(d) => onChange(dateKey(d))} maximumDate={maximumDate}
    />
  );
}

/** Time of day as minutes since midnight, or null when unset. */
export function TimeField({ label, value, onChange, optional = false }: {
  label: string; value: number | null; onChange: (v: number | null) => void; optional?: boolean;
}) {
  const base = new Date(2000, 0, 1, Math.floor((value ?? 0) / 60), (value ?? 0) % 60);
  return (
    <PickerRow
      label={label} icon="clock" mode="time" value={base} display={value === null ? null : formatClock(value)}
      placeholder="Set time" onPick={(d) => onChange(minutesOfDay(d))} onClear={optional ? () => onChange(null) : undefined}
    />
  );
}

/** A date and a time picked separately (Android has no combined picker). Returns epoch milliseconds. */
export function DateTimeField({ label, value, onChange, maximum }: {
  label: string; value: number; onChange: (ms: number) => void; maximum: number;
}) {
  const current = new Date(value);
  return (
    <>
      <PickerRow
        label={`${label} date`} icon="calendar" mode="date" value={current} display={formatDate(dateKey(current))}
        placeholder="Choose date" maximumDate={new Date(maximum)}
        onPick={(d) => onChange(new Date(d.getFullYear(), d.getMonth(), d.getDate(), current.getHours(), current.getMinutes()).getTime())}
      />
      <PickerRow
        label={`${label} time`} icon="clock" mode="time" value={current} display={formatClock(minutesOfDay(current))}
        placeholder="Set time"
        onPick={(d) => onChange(new Date(current.getFullYear(), current.getMonth(), current.getDate(), d.getHours(), d.getMinutes()).getTime())}
      />
    </>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: space.l },
  label: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600', marginBottom: space.s },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  input: { flex: 1, minHeight: MIN_TARGET + 4, flexDirection: 'row', alignItems: 'center', gap: space.s, borderWidth: 1, borderRadius: 10, paddingHorizontal: space.m },
  text: { fontFamily: fonts.body, fontSize: 17 },
});
