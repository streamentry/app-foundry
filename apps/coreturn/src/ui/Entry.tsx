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
import { dayOf, momentOf, sayDay, type Day } from '../logic/day.ts';
import { LEAN, TARGET, usePaint } from './style.ts';
import { PushButton } from './Press.tsx';
import { Txt } from './Txt.tsx';

type EntryProps = Pick<
  TextInputProps,
  'autoCapitalize' | 'autoCorrect' | 'keyboardType' | 'maxLength' | 'multiline'
> & {
  label: string;
  icon: IconName;
  value: string;
  onChange: (text: string) => void;
  placeholder?: string;
  /** For sums: large, leaning, with the currency mark before it. */
  sum?: string;
};

export function Entry({ label, icon, value, onChange, sum, multiline, ...rest }: EntryProps) {
  const paint = usePaint();
  const [active, setActive] = useState(false);
  return (
    <View style={{ gap: 4 }}>
      <Txt kind="small" tone="dim">
        {label}
      </Txt>
      <View
        style={{
          minHeight: sum === undefined ? 52 : 64,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 12,
          borderRadius: 8,
          borderWidth: active ? 2.5 : 1.5,
          borderColor: active ? paint.ink : paint.dim,
          backgroundColor: paint.tag,
        }}
      >
        <Icon name={icon} size={20} color={paint.dim} />
        {sum === undefined || sum === '' ? null : (
          <Txt kind="figure" tone="dim">
            {sum}
          </Txt>
        )}
        <TextInput
          {...rest}
          multiline={multiline}
          accessibilityLabel={label}
          value={value}
          onChangeText={onChange}
          onFocus={() => setActive(true)}
          onBlur={() => setActive(false)}
          placeholderTextColor={paint.dim}
          style={[
            { flex: 1, minHeight: TARGET, paddingVertical: 8, color: paint.ink, fontSize: 17 },
            sum === undefined ? null : { ...LEAN, fontSize: 28 },
          ]}
        />
      </View>
    </View>
  );
}

/** A day out of the system's own calendar. */
export function DayEntry({
  label,
  day,
  today,
  earliest,
  latest,
  onPick,
}: {
  label: string;
  day: Day;
  today: Day;
  earliest?: Day;
  latest?: Day;
  onPick: (day: Day) => void;
}) {
  const paint = usePaint();
  const scheme = useColorScheme();
  const [open, setOpen] = useState(false);
  const noon = (d: Day): Date => new Date(momentOf(d, 12));
  const words = day === today ? 'Today' : sayDay(day, today);
  return (
    <View style={{ gap: 4 }}>
      <Txt kind="small" tone="dim">
        {label}
      </Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${words}`}
        accessibilityHint="Opens the calendar"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => ({
          minHeight: 52,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 12,
          borderRadius: 8,
          borderWidth: 1.5,
          borderColor: paint.dim,
          backgroundColor: paint.tag,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Icon name="calendar" size={20} color={paint.dim} />
        <Txt kind="strong">{words}</Txt>
      </Pressable>
      {open ? (
        <View style={{ gap: 8 }}>
          <DateTimePicker
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            themeVariant={scheme === 'dark' ? 'dark' : 'light'}
            value={noon(day)}
            minimumDate={earliest === undefined ? undefined : noon(earliest)}
            maximumDate={latest === undefined ? undefined : noon(latest)}
            onValueChange={(_event, date) => {
              if (Platform.OS !== 'ios') setOpen(false);
              onPick(dayOf(date));
            }}
            onDismiss={() => setOpen(false)}
          />
          {Platform.OS === 'ios' ? (
            <PushButton label="Close calendar" icon="check" onPress={() => setOpen(false)} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
