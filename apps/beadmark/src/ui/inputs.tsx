import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { dateKey, fromDateKey } from '../domain';
import { hapticSelection } from './haptics';
import { fonts, MIN_TARGET, space, tabular, useBeadTheme } from './theme';

export function Field({ label, help, error, ...input }: TextInputProps & { label: string; help?: string; error?: string | null }) {
  const { p } = useBeadTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        placeholderTextColor={p.muted}
        style={[styles.input, { color: p.ink, backgroundColor: p.panel, borderColor: error ? p.reject : p.rule }, input.multiline ? styles.multiline : null]}
        {...input}
      />
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.reject }]}>{error}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

export function Choice<T extends string>({ label, options, value, onChange, labels, help, disabled }: {
  label: string; options: readonly T[]; value: T | null; onChange: (v: T) => void; labels: Readonly<Record<T, string>>;
  help?: string; disabled?: readonly T[];
}) {
  const { p } = useBeadTheme();
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={styles.chips}>
        {options.map((o) => {
          const on = o === value;
          const off = disabled?.includes(o) ?? false;
          return (
            <Pressable
              key={o}
              accessibilityRole="radio"
              accessibilityState={{ checked: on, disabled: off }}
              disabled={off}
              onPress={() => {
                if (!on) hapticSelection();
                onChange(o);
              }}
              style={[styles.chip, { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.accent : p.panel, opacity: off ? 0.4 : 1 }]}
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

export interface PickItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
}

function PickList({ label, items, value, onPick }: { label: string; items: readonly PickItem[]; value: string | null; onPick: (id: string) => void }) {
  const { p } = useBeadTheme();
  const [filter, setFilter] = useState('');
  const needle = filter.trim().toLocaleLowerCase();
  const shown = items.filter((i) => !needle || `${i.title} ${i.subtitle ?? ''}`.toLocaleLowerCase().includes(needle)).slice(0, 40);
  return (
    <View style={[styles.list, { borderColor: p.rule, backgroundColor: p.panel }]}>
      {items.length > 8 ? (
        <TextInput
          accessibilityLabel={`Filter ${label}`}
          placeholder="Type to filter"
          placeholderTextColor={p.muted}
          value={filter}
          onChangeText={setFilter}
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.filter, { color: p.ink, borderBottomColor: p.rule }]}
        />
      ) : null}
      {shown.length === 0 ? <Text style={[styles.help, styles.listPad, { color: p.muted }]}>No match.</Text> : null}
      {shown.map((i) => (
        <Pressable
          key={i.id}
          accessibilityRole="radio"
          accessibilityState={{ checked: i.id === value }}
          accessibilityLabel={`${i.title}${i.subtitle ? `, ${i.subtitle}` : ''}`}
          onPress={() => onPick(i.id)}
          style={[styles.row, { borderBottomColor: p.rule, backgroundColor: i.id === value ? p.well : p.panel }]}
        >
          <Text style={[styles.rowTitle, { color: p.ink }]}>{i.title}</Text>
          {i.subtitle ? <Text style={[styles.rowSub, { color: p.muted }]}>{i.subtitle}</Text> : null}
        </Pressable>
      ))}
    </View>
  );
}

/** A compact chooser: shows the current choice, expands to a filterable list. For welders and projects. */
export function Picker({ label, items, value, onChange, emptyText, help }: {
  label: string; items: readonly PickItem[]; value: string | null; onChange: (id: string) => void; emptyText: string; help?: string;
}) {
  const { p } = useBeadTheme();
  const [open, setOpen] = useState(false);
  const current = items.find((i) => i.id === value);
  const spoken = current ? `${current.title}${current.subtitle ? `, ${current.subtitle}` : ''}` : 'none chosen';
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${spoken}`}
        accessibilityHint={open ? 'Closes the list' : 'Opens the list'}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        style={[styles.input, styles.pickButton, { backgroundColor: p.panel, borderColor: p.rule }]}
      >
        <Text style={[styles.pickText, { color: current ? p.ink : p.muted }]} numberOfLines={1}>
          {current ? `${current.title}${current.subtitle ? ` · ${current.subtitle}` : ''}` : emptyText}
        </Text>
        <Text style={[styles.pickText, { color: p.accent }]}>{open ? 'Close' : 'Change'}</Text>
      </Pressable>
      {help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
      {open ? <PickList label={label} items={items} value={value} onPick={(id) => { if (id !== value) hapticSelection(); onChange(id); setOpen(false); }} /> : null}
    </View>
  );
}

export function DateField({ label, value, onChange, help, maximumDate }: {
  label: string; value: string | null; onChange: (v: string) => void; help?: string; maximumDate?: Date;
}) {
  const { p, dark } = useBeadTheme();
  const [open, setOpen] = useState(false);
  const current = value ? fromDateKey(value) : new Date();
  const handle = (event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (event.type === 'set' && picked) onChange(dateKey(picked));
  };
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ?? 'not set'}`}
        accessibilityHint="Opens a date picker"
        onPress={() => setOpen((v) => !v)}
        style={[styles.input, styles.pickButton, { backgroundColor: p.panel, borderColor: p.rule }]}
      >
        <Text style={[styles.pickText, tabular, { color: value ? p.ink : p.muted }]}>{value ?? 'Choose a date'}</Text>
      </Pressable>
      {help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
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

const styles = StyleSheet.create({
  field: { marginBottom: space.l },
  label: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600', marginBottom: space.s },
  input: { minHeight: MIN_TARGET + 4, borderWidth: 1, paddingHorizontal: space.m, fontSize: 17, fontFamily: fonts.body },
  multiline: { minHeight: 96, paddingTop: space.m, textAlignVertical: 'top' },
  help: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1 },
  chipText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '700' },
  pickButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m },
  pickText: { fontFamily: fonts.body, fontSize: 17, flexShrink: 1 },
  list: { borderWidth: 1, marginTop: space.s },
  listPad: { padding: space.m },
  filter: { minHeight: MIN_TARGET, paddingHorizontal: space.m, fontSize: 16, borderBottomWidth: StyleSheet.hairlineWidth, fontFamily: fonts.body },
  row: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.m, paddingVertical: space.s, borderBottomWidth: StyleSheet.hairlineWidth },
  rowTitle: { fontFamily: fonts.body, fontSize: 16, fontWeight: '700' },
  rowSub: { fontFamily: fonts.body, fontSize: 14 },
});
