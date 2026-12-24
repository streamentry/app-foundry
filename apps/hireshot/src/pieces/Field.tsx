import { useState } from 'react';
import {
  Platform,
  Pressable,
  TextInput,
  useColorScheme,
  View,
  type TextInputProps,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Icon, type IconName } from '@foundry/icons';
import { at, dayOf, sayStamp } from '../core/time.ts';
import { IconButton, LineButton } from './Buttons.tsx';
import { CORNER, TOUCH, useTint } from './look.ts';
import { Say } from './Say.tsx';

type FieldProps = Omit<TextInputProps, 'value' | 'onChange' | 'onChangeText' | 'style'> & {
  label: string;
  icon: IconName;
  value: string;
  onChange: (value: string) => void;
};

/** A labelled line to write on. */
export function Field({ label, icon, value, onChange, multiline, ...rest }: FieldProps) {
  const tint = useTint();
  const [active, setActive] = useState(false);
  return (
    <View style={{ gap: 4 }}>
      <Say kind="small" tone="dim">
        {label}
      </Say>
      <View
        style={{
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          gap: 10,
          paddingHorizontal: 12,
          borderRadius: CORNER,
          borderWidth: active ? 2 : 1,
          margin: active ? 0 : 1,
          borderColor: active ? tint.ink : tint.edge,
          backgroundColor: tint.sheet,
        }}
      >
        <View style={{ paddingTop: multiline ? 13 : 0 }}>
          <Icon name={icon} size={20} color={tint.dim} />
        </View>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChange}
          multiline={multiline}
          onFocus={() => setActive(true)}
          onBlur={() => setActive(false)}
          placeholderTextColor={tint.dim}
          style={{
            flex: 1,
            minHeight: multiline ? 88 : TOUCH,
            paddingVertical: 10,
            fontSize: 17,
            color: tint.ink,
            textAlignVertical: multiline ? 'top' : 'center',
          }}
          {...rest}
        />
      </View>
    </View>
  );
}

const NEXT_HOUR = 17;
const FIRST = new Date(2000, 0, 1);
const LAST = new Date(2099, 11, 31, 23, 59);
/** A day and a time from the system's own pickers. Without a value it offers to set one. */
export function MomentField({
  label,
  value,
  onChange,
  clearable = false,
  usual,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  clearable?: boolean;
  /** Where the picker starts when there is no value yet. */
  usual: number;
}) {
  const tint = useTint();
  const dark = useColorScheme() === 'dark';
  const [open, setOpen] = useState<'date' | 'time' | null>(null);
  const shown = value ?? usual;
  const words = value === null ? 'Not set' : sayStamp(value);
  const pick = (mode: 'date' | 'time', picked: Date): void => {
    const old = new Date(shown);
    const time = mode === 'time' ? picked : old;
    const day = mode === 'date' ? dayOf(picked.getTime()) : dayOf(shown);
    onChange(at(day, time.getHours(), time.getMinutes()));
  };
  const picker = (mode: 'date' | 'time') => (
    <DateTimePicker
      key={mode}
      mode={mode}
      display={Platform.OS === 'ios' ? (mode === 'date' ? 'inline' : 'spinner') : 'default'}
      themeVariant={dark ? 'dark' : 'light'}
      value={new Date(shown)}
      minimumDate={FIRST}
      maximumDate={LAST}
      onValueChange={(_event, date) => {
        pick(mode, date);
        // Android shows one dialog after the other.
        if (Platform.OS === 'android') setOpen(mode === 'date' ? 'time' : null);
      }}
      onDismiss={() => setOpen(null)}
    />
  );
  return (
    <View style={{ gap: 4 }}>
      <Say kind="small" tone="dim">
        {label}
      </Say>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${words}`}
          accessibilityHint="Opens the calendar and the clock"
          accessibilityState={{ expanded: open !== null }}
          onPress={() => setOpen(open === null ? 'date' : null)}
          style={({ pressed }) => ({
            flex: 1,
            minHeight: TOUCH + 4,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingHorizontal: 12,
            borderRadius: CORNER,
            borderWidth: 1,
            borderColor: tint.edge,
            backgroundColor: tint.sheet,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Icon name="calendar" size={20} color={tint.dim} />
          <Say style={{ flexShrink: 1 }}>{words}</Say>
        </Pressable>
        {clearable && value !== null ? (
          <IconButton
            icon="close"
            label={`Remove ${label.toLowerCase()}`}
            onPress={() => onChange(null)}
          />
        ) : null}
      </View>
      {open === null ? null : Platform.OS === 'ios' ? (
        <View>
          {picker('date')}
          {picker('time')}
          <LineButton
            label="Set"
            icon="check"
            spoken={`Set ${label.toLowerCase()}`}
            onPress={() => {
              if (value === null) onChange(shown);
              setOpen(null);
            }}
          />
        </View>
      ) : (
        picker(open)
      )}
    </View>
  );
}
/** Five in the afternoon of the next day: when most hires are due. */
export const nextAfternoon = (from: number): number => at(dayOf(from + 86_400_000), NEXT_HOUR);
