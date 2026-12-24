import { useState } from 'react';
import { Platform, Pressable, useColorScheme, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { atHour, dayOf, type Day } from '../domain/days.ts';
import { plainDay } from '../domain/words.ts';
import { PlainButton } from './controls.tsx';
import { Mark, Say } from './Say.tsx';
import { TOUCH, usePalette } from './theme.ts';

const NOON = 12;

/** Today unless the stop is being written up late. The system picker, with no day after today to pick. */
export function DayField({
  day,
  today,
  onPick,
}: {
  day: Day | null;
  today: Day;
  onPick: (day: Day | null) => void;
}) {
  const p = usePalette();
  const scheme = useColorScheme();
  const [open, setOpen] = useState(false);
  const words = day === null || day === today ? 'Today' : plainDay(day);
  const choose = (date: Date): void => {
    if (Platform.OS === 'android') setOpen(false);
    const picked = dayOf(date);
    onPick(picked === today ? null : picked);
  };
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Day of the stop: ${words}`}
        accessibilityHint="Opens the date picker"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((o) => !o)}
        style={({ pressed }) => ({
          minHeight: TOUCH,
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          gap: 8,
          paddingEnd: 12,
          backgroundColor: pressed ? p.rule : 'transparent',
        })}
      >
        <Mark name="calendar" tone="faint" />
        <Say style={{ fontWeight: '600' }}>{words}</Say>
        <Mark name={open ? 'chevronUp' : 'chevronDown'} size={14} tone="faint" />
      </Pressable>
      {open ? (
        <>
          <DateTimePicker
            mode="date"
            value={new Date(atHour(day ?? today, NOON))}
            maximumDate={new Date(atHour(today, NOON))}
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            themeVariant={scheme === 'dark' ? 'dark' : 'light'}
            accentColor={p.out}
            onValueChange={(_, date) => choose(date)}
            onDismiss={() => setOpen(false)}
          />
          {Platform.OS === 'ios' ? (
            <PlainButton label="Close calendar" icon="check" onPress={() => setOpen(false)} />
          ) : null}
        </>
      ) : null}
    </View>
  );
}
